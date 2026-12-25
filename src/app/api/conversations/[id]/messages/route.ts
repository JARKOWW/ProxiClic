import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { findConversationFor, listMessages, markConversationRead } from '@/lib/conversations';
import { jsonError, NO_STORE } from '@/lib/http';
import { idSchema } from '@/lib/validation';

/** Nouveaux messages d'une conversation (?after=dernier numéro affiché). Demandé toutes les 3 s par le chat. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Non authentifié.', 401);

  const id = idSchema.safeParse((await params).id);
  const after = Number(request.nextUrl.searchParams.get('after') ?? 0);
  if (!id.success || !Number.isInteger(after) || after < 0) return jsonError('Requête invalide.', 400);

  const conversation = await findConversationFor(id.data, user.id);
  if (!conversation) return jsonError('Conversation introuvable.', 404);

  const messages = await listMessages(conversation.id, after);
  // Le membre est en train de lire : ce qu'il reçoit est donc lu.
  if (messages.some((message) => message.senderId !== user.id)) await markConversationRead(conversation.id, user.id);

  return NextResponse.json({ messages }, { headers: NO_STORE });
}
