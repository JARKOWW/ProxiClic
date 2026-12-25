import { and, eq, isNull } from 'drizzle-orm';
import { NextResponse, type NextRequest } from 'next/server';
import { db } from '@/db';
import { users } from '@/db/schema';
import { consumeAuthToken } from '@/lib/tokens';

/** Lien de l'e-mail d'inscription (?jeton=…) : confirme l'adresse, puis renvoie à l'accueil. */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get('jeton') ?? '';
  const userId = await consumeAuthToken(token, 'verify-email');
  if (userId) {
    await db
      .update(users)
      .set({ emailVerifiedAt: new Date() })
      .where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
  }

  // Derrière nginx, le serveur ne voit que son adresse interne : APP_URL passe d'abord.
  const site = process.env.APP_URL?.trim() || request.nextUrl.origin;
  const target = new URL(`/?ok=${userId ? 'email-verifie' : 'lien-invalide'}`, site);
  return NextResponse.redirect(target, { headers: { 'Referrer-Policy': 'no-referrer' } });
}
