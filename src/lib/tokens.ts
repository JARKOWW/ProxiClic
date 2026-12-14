import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '@/db';
import { authTokens, type AuthTokenPurpose } from '@/db/schema';

/** Durées de validité des liens envoyés par e-mail. */
export const TOKEN_TTL_MS: Record<AuthTokenPurpose, number> = {
  'verify-email': 7 * 86_400_000,
  'reset-password': 60 * 60_000,
};

const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/** Crée un jeton à usage unique (les précédents du même type sont annulés) et renvoie sa valeur en clair. */
export async function createAuthToken(userId: number, purpose: AuthTokenPurpose): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.transaction(async (tx) => {
    await tx.delete(authTokens).where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose)));
    await tx.insert(authTokens).values({
      userId,
      purpose,
      tokenHash: hash(token),
      expiresAt: new Date(Date.now() + TOKEN_TTL_MS[purpose]),
    });
  });
  return token;
}

/** Utilise un jeton : renvoie l'utilisateur concerné et le supprime, ou null s'il est inconnu ou expiré. */
export async function consumeAuthToken(token: string, purpose: AuthTokenPurpose): Promise<number | null> {
  if (!/^[\w-]{40,60}$/.test(token)) return null;
  const [row] = await db
    .delete(authTokens)
    .where(and(eq(authTokens.tokenHash, hash(token)), eq(authTokens.purpose, purpose), gt(authTokens.expiresAt, new Date())))
    .returning({ userId: authTokens.userId });
  return row?.userId ?? null;
}

/** Vérifie qu'un jeton est encore valable, sans l'utiliser (affichage du formulaire de nouveau mot de passe). */
export async function peekAuthToken(token: string, purpose: AuthTokenPurpose): Promise<boolean> {
  if (!/^[\w-]{40,60}$/.test(token)) return false;
  const row = await db.query.authTokens.findFirst({
    where: and(eq(authTokens.tokenHash, hash(token)), eq(authTokens.purpose, purpose), gt(authTokens.expiresAt, new Date())),
    columns: { id: true },
  });
  return !!row;
}
