// Session = jeton signé, rangé dans un cookie que le JavaScript de la page ne peut pas lire.
import { jwtVerify, SignJWT } from 'jose';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'proxitech_session';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 jours

/** `version` = users.session_version. On l'augmente en base → tous les anciens jetons sont morts. */
type Session = { userId: number; version: number };

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET est manquant ou trop court (32 caractères minimum). Voir .env.example.');
  }
  return new TextEncoder().encode(secret);
}

/** Connecte : crée le jeton et pose le cookie. */
export async function createSession(userId: number, version: number): Promise<void> {
  const token = await new SignJWT({ v: version })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  });
}

/** Lit le cookie. Absent, expiré ou falsifié → null. */
export async function readSession(): Promise<Session | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    const userId = Number(payload.sub);
    const version = typeof payload.v === 'number' ? payload.v : 0;
    return Number.isInteger(userId) && userId > 0 ? { userId, version } : null;
  } catch {
    return null;
  }
}

/** Déconnecte : retire le cookie. */
export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE_NAME);
}
