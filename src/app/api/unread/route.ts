import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { unreadTotal } from '@/lib/conversations';
import { jsonError, NO_STORE } from '@/lib/http';

/** Nombre de messages non lus. Demandé régulièrement par la pastille du menu. */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return jsonError('Non authentifié.', 401);

  return NextResponse.json({ count: await unreadTotal(user.id) }, { headers: NO_STORE });
}
