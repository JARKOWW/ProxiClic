// Liens à usage unique envoyés par e-mail : confirmer son adresse, changer son mot de passe.
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '@/db';
import { authTokens, type AuthTokenPurpose } from '@/db/schema';
import { DAY, HOUR } from './time';

/** Durée de vie d'un lien. À changer aussi dans le texte des e-mails (lib/auth-emails.ts). */
const LIFETIME: Record<AuthTokenPurpose, number> = {
  'verify-email': 7 * DAY,
  'reset-password': 1 * HOUR,
};

// La base garde seulement l'empreinte : base volée → liens inutilisables.
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

const looksValid = (token: string) => /^[\w-]{40,60}$/.test(token);

/** Bon jeton, bon usage, pas expiré. */
const matching = (token: string, purpose: AuthTokenPurpose) =>
  and(eq(authTokens.tokenHash, hash(token)), eq(authTokens.purpose, purpose), gt(authTokens.expiresAt, new Date()));

/** Crée un jeton. Les anciens du même type ne marchent plus. */
export async function createAuthToken(userId: number, purpose: AuthTokenPurpose): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  await db.transaction(async (tx) => {
    await tx.delete(authTokens).where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose)));
    await tx.insert(authTokens).values({
      userId,
      purpose,
      tokenHash: hash(token),
      expiresAt: new Date(Date.now() + LIFETIME[purpose]),
    });
  });
  return token;
}

/** Utilise le jeton (il est effacé) et renvoie le membre. Faux ou expiré → null. */
export async function consumeAuthToken(token: string, purpose: AuthTokenPurpose): Promise<number | null> {
  if (!looksValid(token)) return null;
  const [row] = await db.delete(authTokens).where(matching(token, purpose)).returning({ userId: authTokens.userId });
  return row?.userId ?? null;
}

/** Jeton encore bon ? Ne l'utilise pas (sert à afficher ou non le formulaire). */
export async function peekAuthToken(token: string, purpose: AuthTokenPurpose): Promise<boolean> {
  if (!looksValid(token)) return false;
  const row = await db.query.authTokens.findFirst({ where: matching(token, purpose), columns: { id: true } });
  return !!row;
}
