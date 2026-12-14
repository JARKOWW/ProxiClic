import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { runPurge } from '@/lib/purge';

/**
 * Purge quotidienne, appelée par la tâche planifiée de Vercel (vercel.json → crons).
 * Vercel envoie « Authorization: Bearer <CRON_SECRET> » : sans ce secret, la route refuse tout appel.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(request.headers.get('authorization') ?? '');
  if (!secret || expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return NextResponse.json({ error: 'Non autorisé.' }, { status: 401 });
  }

  const result = await runPurge();
  console.info('Purge quotidienne', result);
  return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
}
