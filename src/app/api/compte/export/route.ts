import { NextResponse } from 'next/server';
import { exportAccountData } from '@/lib/account';
import { getCurrentUser } from '@/lib/auth';
import { jsonError, NO_STORE } from '@/lib/http';

/** Bouton « Télécharger mes données » : fichier JSON du membre connecté (droit d'accès RGPD). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError('Non authentifié.', 401);

  const data = await exportAccountData(user.id);
  if (!data) return jsonError('Compte introuvable.', 404);

  const today = new Date().toISOString().slice(0, 10);
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      ...NO_STORE,
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="proxiclic-mes-donnees-${today}.json"`,
    },
  });
}
