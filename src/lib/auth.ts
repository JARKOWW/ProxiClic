import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { db } from '@/db';
import { users, type User } from '@/db/schema';
import type { Role } from './constants';
import { readSession } from './session';

const BCRYPT_COST = 12;

export type SessionUser = Omit<User, 'passwordHash' | 'sessionVersion'>;

export const hashPassword = (plain: string) => bcrypt.hash(plain, BCRYPT_COST);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Utilisateur connecté (sans le hash du mot de passe), mémorisé le temps d'une requête. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await readSession();
  if (!session) return null;
  const user = await db.query.users.findFirst({ where: eq(users.id, session.userId), columns: { passwordHash: false } });
  // Jeton émis avant un changement de mot de passe (ou une réinitialisation des sessions) : refusé.
  if (!user || user.sessionVersion !== session.version) return null;
  // Compte suspendu par un administrateur : la session n'est plus reconnue.
  if (user.blockedAt) return null;
  const { sessionVersion: _version, ...rest } = user;
  return rest;
});

/** Message affiché quand une action demande une adresse e-mail confirmée. */
export const UNVERIFIED_EMAIL_ERROR =
  'Confirmez d’abord votre adresse e-mail : ouvrez le lien que nous vous avons envoyé (vous pouvez le recevoir à nouveau depuis le bandeau en haut de la page).';

/** Adresses e-mail des administrateurs (variable ADMIN_EMAILS, séparées par des virgules). */
export function isAdmin(user: { email: string; emailVerifiedAt: Date | null } | null): boolean {
  if (!user?.emailVerifiedAt) return false;
  const admins = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(user.email.toLowerCase());
}

/** À utiliser dans les pages et actions protégées : redirige vers la connexion si besoin. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/connexion');
  return user;
}

/** Page unique de l'affichage simplifié des demandeurs. */
export const SIMPLE_HOME = '/mon-espace';

type HomeUser = { role: Role; simpleView: boolean };

export const usesSimpleView = (user: HomeUser) => user.role === 'client' && user.simpleView;

export const homeFor = (user: HomeUser) =>
  user.role === 'helper' ? '/demandes' : usesSimpleView(user) ? SIMPLE_HOME : '/mes-demandes';

/**
 * Où renvoyer un demandeur après une action : en affichage simplifié, tout se passe sur une seule page,
 * on y revient donc toujours (avec le même message de confirmation).
 */
export function afterAction(user: HomeUser, path: string, ok?: string): string {
  if (usesSimpleView(user)) return ok ? `${SIMPLE_HOME}?ok=${ok}` : SIMPLE_HOME;
  return ok ? `${path}?ok=${ok}` : path;
}

/** Pages et actions réservées aux administrateurs : renvoie une page introuvable aux autres. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}
