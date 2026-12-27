// Qui est connecté ? Qui est administrateur ? À appeler au début de chaque page et action protégée.
import { eq } from 'drizzle-orm';
import { notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { db } from '@/db';
import { users, type User } from '@/db/schema';
import { readSession } from './session';

/** Membre connecté, sans son mot de passe. */
export type SessionUser = Omit<User, 'passwordHash' | 'sessionVersion'>;

// ─── Membre connecté ───

/** Membre connecté, ou null. `cache` : une seule lecture en base par page. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await readSession();
  if (!session) return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
    columns: { passwordHash: false },
  });
  // Session d'avant un changement de mot de passe ou une déconnexion → refusée.
  if (!user || user.sessionVersion !== session.version) return null;
  // Compte suspendu → plus connecté.
  if (user.blockedAt) return null;

  const { sessionVersion: _version, ...rest } = user;
  return rest;
});

/** Page ou action réservée aux membres. Pas connecté → page de connexion. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/connexion');
  return user;
}

/** À afficher quand l'e-mail du membre n'est pas encore confirmé. */
export const UNVERIFIED_EMAIL_ERROR =
  'Confirmez d’abord votre adresse e-mail : ouvrez le lien que nous vous avons envoyé (vous pouvez le recevoir à nouveau depuis le bandeau en haut de la page).';

// ─── Administrateurs ───

/** E-mails de ADMIN_EMAILS (séparés par des virgules). */
export const adminEmails = () =>
  (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

/** Admin = e-mail confirmé ET présent dans ADMIN_EMAILS. */
export function isAdmin(user: { email: string; emailVerifiedAt: Date | null } | null): boolean {
  if (!user?.emailVerifiedAt) return false;
  return adminEmails().includes(user.email.toLowerCase());
}

/** Page ou action réservée aux admins. Les autres voient « page introuvable ». */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!isAdmin(user)) notFound();
  return user;
}
