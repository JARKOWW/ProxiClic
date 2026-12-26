'use server';
// Entrer et sortir du site : inscription, connexion, déconnexion, mot de passe oublié.

import { eq, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { users } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { sendPasswordResetEmail, sendVerificationEmail } from '@/lib/auth-emails';
import { findCommune } from '@/lib/communes';
import { fieldErrors, FIX_FIELDS, formValues, tooManyTries, type FormState } from '@/lib/form';
import { clientIp } from '@/lib/http';
import { legalInfo } from '@/lib/legal';
import { homeFor } from '@/lib/navigation';
import { hashPassword, verifyPassword } from '@/lib/password';
import { giveBackTry, rateLimit, resetRateLimit } from '@/lib/rate-limit';
import { createSession, destroySession, readSession } from '@/lib/session';
import { consumeAuthToken } from '@/lib/tokens';
import {
  accountErrors,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@/lib/validation';

// ─── Inscription ───

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  // `values` repart vers le formulaire : jamais le mot de passe dedans.
  const { password: _password, ...values } = formValues(formData);

  // 1. Vérifie les champs et la ville.
  const parsed = registerSchema.safeParse(formValues(formData));
  const place = await findCommune(values);
  if (!parsed.success || !place.commune) {
    return { error: FIX_FIELDS, fieldErrors: accountErrors(parsed, place, values), values };
  }

  const limit = await rateLimit('register', await clientIp());
  if (!limit.allowed) return { error: tooManyTries(limit.retryAfterMin), values };

  // 2. E-mail déjà pris ?
  const { password, ...data } = parsed.data;
  const existing = await db.query.users.findFirst({ where: eq(users.email, data.email), columns: { id: true } });
  if (existing) {
    return {
      error: FIX_FIELDS,
      fieldErrors: { email: ['Un compte existe déjà avec cette adresse e-mail. Essayez de vous connecter.'] },
      values,
    };
  }

  // 3. Crée le compte.
  const now = new Date();
  const [created] = await db
    .insert(users)
    .values({
      ...data,
      city: place.commune.name,
      cityCode: place.commune.code,
      passwordHash: await hashPassword(password),
      termsAcceptedAt: now,
      lastLoginAt: now,
    })
    .returning({ id: users.id, sessionVersion: users.sessionVersion });

  // 4. Envoie l'e-mail de confirmation et connecte.
  await sendVerificationEmail({ id: created.id, email: data.email, firstName: data.firstName });
  await createSession(created.id, created.sessionVersion);
  redirect(`${homeFor(data)}?ok=bienvenue`);
}

/** Bouton « Renvoyer l'e-mail » du bandeau de confirmation. */
export async function resendVerification(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) return undefined;

  if (!(await rateLimit('verify-resend', user.id)).allowed) {
    return { error: 'Vous avez déjà demandé plusieurs e-mails. Réessayez dans une heure.' };
  }
  await sendVerificationEmail(user);
  return { success: `Un nouvel e-mail a été envoyé à ${user.email}.` };
}

// ─── Connexion et déconnexion ───

/** Faux mot de passe chiffré. E-mail inconnu → on compare quand même : même durée, l'attaquant n'apprend rien. */
const DUMMY_HASH = '$2b$12$CwTycUXWue0Thq9StjUM0uJ8rG0pV0YvX4rU0mJ3p3mF0kT1x9yWm';

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const { password: _password, ...values } = formValues(formData);
  const parsed = loginSchema.safeParse(formValues(formData));
  if (!parsed.success) return { error: FIX_FIELDS, fieldErrors: fieldErrors(parsed.error), values };
  const { email, password } = parsed.data;

  // 1. Trop d'essais ? Dans l'ordre : par IP, par e-mail + IP, par e-mail (attaque depuis plusieurs IP).
  // On s'arrête au premier blocage : une IP bloquée ne peut plus bloquer le compte d'un autre.
  const ip = await clientIp();
  const emailAndIp = `${email}:${ip}`;
  for (const [name, who] of [
    ['login-ip', ip],
    ['login', emailAndIp],
    ['login-account', email],
  ] as const) {
    const limit = await rateLimit(name, who);
    if (!limit.allowed) {
      return {
        error: `Trop de tentatives de connexion. Veuillez réessayer dans ${limit.retryAfterMin} minutes.`,
        values,
      };
    }
  }

  // 2. Bon mot de passe ? Même message dans les deux cas : on ne dit pas quels e-mails sont inscrits.
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) return { error: 'Adresse e-mail ou mot de passe incorrect.', values };

  // 3. Compte suspendu ?
  if (user.blockedAt) {
    const { contactEmail, contactConfigured } = legalInfo();
    const contact = contactConfigured ? ` Pour toute question, écrivez à ${contactEmail}.` : '';
    return { error: `Ce compte a été suspendu.${contact}`, values };
  }

  // 4. Connecte.
  await resetRateLimit('login', emailAndIp);
  await giveBackTry('login-ip', ip);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id, user.sessionVersion);
  redirect(homeFor(user));
}

/** Déconnecte tous les appareils (utile sur un ordinateur partagé). */
export async function logout(): Promise<void> {
  const session = await readSession();
  if (session) {
    await db
      .update(users)
      .set({ sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, session.userId));
  }
  await destroySession();
  redirect('/');
}

// ─── Mot de passe oublié ───

/** Étape 1 : envoie le lien. Même réponse si l'e-mail est inconnu : on ne dit pas qui est inscrit. */
export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { error: FIX_FIELDS, fieldErrors: fieldErrors(parsed.error), values };
  const { email } = parsed.data;

  const limits = await Promise.all([rateLimit('forgot', await clientIp()), rateLimit('forgot-account', email)]);
  const blocked = limits.find((limit) => !limit.allowed);
  if (blocked) {
    return { error: `Trop de demandes. Veuillez réessayer dans ${blocked.retryAfterMin} minutes.`, values };
  }

  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: { id: true, email: true, firstName: true, blockedAt: true },
  });
  if (user && !user.blockedAt) await sendPasswordResetEmail(user);

  return {
    success:
      'Si un compte existe avec cette adresse, vous allez recevoir un e-mail avec un lien pour choisir un nouveau mot de passe. Pensez à regarder dans les courriers indésirables.',
  };
}

/** Étape 2 : la personne a ouvert le lien et choisit son nouveau mot de passe. */
export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get('token') ?? '',
    newPassword: formData.get('newPassword') ?? '',
    confirmPassword: formData.get('confirmPassword') ?? '',
  });
  if (!parsed.success) return { error: FIX_FIELDS, fieldErrors: fieldErrors(parsed.error) };

  if (!(await rateLimit('reset', await clientIp())).allowed) {
    return { error: 'Trop de tentatives. Veuillez réessayer plus tard.' };
  }

  const userId = await consumeAuthToken(parsed.data.token, 'reset-password');
  if (!userId) redirect('/mot-de-passe-oublie?ok=lien-invalide');

  const [updated] = await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.newPassword),
      // Déconnecte tous les appareils.
      sessionVersion: sql`${users.sessionVersion} + 1`,
      // Le lien reçu prouve que l'e-mail est à elle : on le confirme au passage.
      emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, ${Date.now()})`,
    })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      email: users.email,
      role: users.role,
      simpleView: users.simpleView,
      sessionVersion: users.sessionVersion,
      blockedAt: users.blockedAt,
    });
  if (!updated || updated.blockedAt) redirect('/connexion');

  await resetRateLimit('login-account', updated.email);
  await createSession(updated.id, updated.sessionVersion);
  redirect(`${homeFor(updated)}?ok=mot-de-passe-change`);
}
