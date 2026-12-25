import { NextResponse, type NextRequest } from 'next/server';
import { communesFor } from '@/lib/communes';
import { jsonError } from '@/lib/http';

/** Villes d'un code postal (?cp=69004), pour les formulaires d'inscription et de profil. */
export async function GET(request: NextRequest) {
  const postalCode = request.nextUrl.searchParams.get('cp') ?? '';
  if (!/^\d{5}$/.test(postalCode)) return jsonError('Code postal invalide.', 400);

  const cities = (await communesFor(postalCode)).map((commune) => commune.name);
  return NextResponse.json({ cities }, { headers: { 'Cache-Control': 'public, max-age=86400' } });
}
