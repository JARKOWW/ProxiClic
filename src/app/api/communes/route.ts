import { NextResponse, type NextRequest } from 'next/server';
import { communesFor } from '@/lib/communes';

/** Villes d'un code postal, pour la liste de choix des formulaires d'inscription et de profil. */
export async function GET(request: NextRequest) {
  const postalCode = request.nextUrl.searchParams.get('cp') ?? '';
  if (!/^\d{5}$/.test(postalCode)) return NextResponse.json({ error: 'Code postal invalide.' }, { status: 400 });

  const communes = await communesFor(postalCode);
  return NextResponse.json(
    { cities: communes.map((commune) => commune.name) },
    { headers: { 'Cache-Control': 'public, max-age=86400' } },
  );
}
