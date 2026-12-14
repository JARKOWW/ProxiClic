import { and, eq, isNull } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { consumeAuthToken } from '@/lib/tokens';

/** Lien reçu par e-mail après l'inscription : confirme l'adresse puis renvoie vers l'accueil. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('jeton') ?? '';
  const userId = await consumeAuthToken(token, 'verify-email');
  if (userId) {
    await db
      .update(users)
      .set({ emailVerifiedAt: new Date() })
      .where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
  }
  // Derrière nginx, l'adresse vue par le serveur est interne : on préfère APP_URL quand elle est définie.
  const base = process.env.APP_URL?.trim() || request.nextUrl.origin;
  const target = new URL(`/?ok=${userId ? 'email-verifie' : 'lien-invalide'}`, base);
  return NextResponse.redirect(target, { headers: { 'Referrer-Policy': 'no-referrer' } });
}
