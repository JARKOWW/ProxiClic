'use server';

import { eq, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { users } from '@/db/schema';
import { sendPasswordResetEmail, sendVerificationEmail } from '@/lib/auth-emails';
import { getCurrentUser, hashPassword, homeFor, verifyPassword } from '@/lib/auth';
import { findCommune } from '@/lib/communes';
import { legalInfo } from '@/lib/legal';
import { clientIp, rateLimit, resetRateLimit } from '@/lib/rate-limit';
import { createSession, destroySession, readSession } from '@/lib/session';
import { consumeAuthToken } from '@/lib/tokens';
import {
  fieldErrors,
  fieldErrorsWithBirthDate,
  forgotPasswordSchema,
  formValues,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  type FormState,
} from '@/lib/validation';

// Hash factice : permet de garder un temps de réponse constant quand l'e-mail est inconnu.
const DUMMY_HASH = '$2b$12$CwTycUXWue0Thq9StjUM0uJ8rG0pV0YvX4rU0mJ3p3mF0kT1x9yWm';

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const { password: _password, ...values } = formValues(formData);
  const parsed = registerSchema.safeParse(formValues(formData));
  const place = await findCommune(values);
  if (!parsed.success || 'errors' in place) {
    return {
      error: 'Certains champs sont à corriger.',
      fieldErrors: {
        ...('errors' in place ? place.errors : {}),
        ...(parsed.success ? {} : fieldErrorsWithBirthDate(parsed.error, values)),
      },
      values,
    };
  }

  const limit = await rateLimit(`register:${await clientIp()}`, 10, 60 * 60_000);
  if (!limit.allowed) {
    return { error: `Trop de tentatives. Veuillez réessayer dans ${limit.retryAfterMin} minutes.`, values };
  }

  const { password, ...data } = { ...parsed.data, city: place.commune.name, cityCode: place.commune.code };
  const existing = await db.query.users.findFirst({ where: eq(users.email, data.email), columns: { id: true } });
  if (existing) {
    return {
      error: 'Certains champs sont à corriger.',
      fieldErrors: { email: ['Un compte existe déjà avec cette adresse e-mail. Essayez de vous connecter.'] },
      values,
    };
  }

  const now = new Date();
  const [created] = await db
    .insert(users)
    .values({ ...data, passwordHash: await hashPassword(password), termsAcceptedAt: now, lastLoginAt: now })
    .returning({ id: users.id, sessionVersion: users.sessionVersion });

  await sendVerificationEmail({ id: created.id, email: data.email, firstName: data.firstName });
  await createSession(created.id, created.sessionVersion);
  redirect(`${homeFor(data)}?ok=bienvenue`);
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const { password: _password, ...values } = formValues(formData);
  const parsed = loginSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return { error: 'Certains champs sont à corriger.', fieldErrors: fieldErrors(parsed.error), values };
  }

  const { email, password } = parsed.data;
  // Deux compteurs : 5 essais par adresse e-mail et par IP, et 20 par adresse e-mail toutes IP confondues
  // (contre une attaque répartie sur plusieurs adresses IP).
  const limitKey = `login:${email}:${await clientIp()}`;
  const [perIp, perAccount] = await Promise.all([
    rateLimit(limitKey, 5, 15 * 60_000),
    rateLimit(`login-account:${email}`, 20, 60 * 60_000),
  ]);
  const blocked = !perIp.allowed ? perIp : !perAccount.allowed ? perAccount : null;
  if (blocked) {
    return {
      error: `Trop de tentatives de connexion. Veuillez réessayer dans ${blocked.retryAfterMin} minutes.`,
      values,
    };
  }

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !valid) {
    // Message volontairement identique dans les deux cas, pour ne pas révéler quels e-mails sont inscrits.
    return { error: 'Adresse e-mail ou mot de passe incorrect.', values };
  }

  if (user.blockedAt) {
    const { contactEmail, contactConfigured } = legalInfo();
    return {
      error: `Ce compte a été suspendu.${contactConfigured ? ` Pour toute question, écrivez à ${contactEmail}.` : ''}`,
      values,
    };
  }

  await resetRateLimit(limitKey);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSession(user.id, user.sessionVersion);
  redirect(homeFor(user));
}

/** Déconnexion : le jeton de session est aussi révoqué côté serveur (utile sur un ordinateur partagé). */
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

/**
 * Mot de passe oublié : envoie un lien de réinitialisation. La réponse est la même que l'adresse soit
 * inscrite ou non, pour ne pas révéler qui a un compte.
 */
export async function forgotPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = formValues(formData);
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) {
    return { error: 'Certains champs sont à corriger.', fieldErrors: fieldErrors(parsed.error), values };
  }

  const { email } = parsed.data;
  const [perIp, perEmail] = await Promise.all([
    rateLimit(`forgot:${await clientIp()}`, 10, 60 * 60_000),
    rateLimit(`forgot-account:${email}`, 3, 60 * 60_000),
  ]);
  const blocked = !perIp.allowed ? perIp : !perEmail.allowed ? perEmail : null;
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

/** Nouveau mot de passe choisi depuis le lien reçu par e-mail. */
export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const input = {
    token: formData.get('token') ?? '',
    newPassword: formData.get('newPassword') ?? '',
    confirmPassword: formData.get('confirmPassword') ?? '',
  };
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { error: 'Certains champs sont à corriger.', fieldErrors: fieldErrors(parsed.error) };

  if (!(await rateLimit(`reset:${await clientIp()}`, 10, 60 * 60_000)).allowed) {
    return { error: 'Trop de tentatives. Veuillez réessayer plus tard.' };
  }

  const userId = await consumeAuthToken(parsed.data.token, 'reset-password');
  if (!userId) redirect('/mot-de-passe-oublie?ok=lien-invalide');

  // Le lien prouve l'accès à la boîte e-mail : l'adresse est confirmée au passage.
  // Toutes les sessions ouvertes sont fermées.
  const [updated] = await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.newPassword),
      sessionVersion: sql`${users.sessionVersion} + 1`,
      emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, ${Date.now()})`,
    })
    .where(eq(users.id, userId))
    .returning({ id: users.id, sessionVersion: users.sessionVersion, email: users.email, blockedAt: users.blockedAt, role: users.role, simpleView: users.simpleView });
  if (!updated || updated.blockedAt) redirect('/connexion');

  await resetRateLimit(`login-account:${updated.email}`);
  await createSession(updated.id, updated.sessionVersion);
  redirect(`${homeFor(updated)}?ok=mot-de-passe-change`);
}

/** Renvoie l'e-mail de confirmation de l'adresse. */
export async function resendVerification(): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user || user.emailVerifiedAt) return undefined;
  if (!(await rateLimit(`verify-resend:${user.id}`, 3, 60 * 60_000)).allowed) {
    return { error: 'Vous avez déjà demandé plusieurs e-mails. Réessayez dans une heure.' };
  }
  await sendVerificationEmail(user);
  return { success: `Un nouvel e-mail a été envoyé à ${user.email}.` };
}
