import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { jsonError, NO_STORE } from '@/lib/http';
import { runPurge } from '@/lib/purge';

/** Ménage quotidien, appelé par Vercel (horaire dans vercel.json). Sans le bon CRON_SECRET : refusé. */
export async function GET(request: Request) {
  if (!hasCronSecret(request)) return jsonError('Non autorisé.', 401);

  const result = await runPurge();
  console.info('Purge quotidienne', result);
  return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE });
}

/** Comparaison à durée constante : le temps de réponse ne donne aucun indice sur le secret. */
function hasCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get('authorization') ?? '');
  return !!secret && expected.length === received.length && timingSafeEqual(expected, received);
}
