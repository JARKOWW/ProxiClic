'use server';
// Messagerie : ouvrir une discussion, envoyer un message.

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { requests } from '@/db/schema';
import { requireUser } from '@/lib/auth';
import { findConversationFor, getOrCreateConversation, postMessage, type ChatMessage } from '@/lib/conversations';
import type { FormState } from '@/lib/form';
import { SIMPLE_HOME } from '@/lib/navigation';
import { emailNewMessage } from '@/lib/notifications';
import { rateLimit } from '@/lib/rate-limit';
import { idSchema, messageSchema } from '@/lib/validation';

/** Bouton « Envoyer un message » d'une demande (aidant) : ouvre la discussion avec son auteur. */
export async function startConversation(requestId: number): Promise<void> {
  const user = await requireUser();
  const id = idSchema.safeParse(requestId);
  if (!id.success || user.role !== 'helper' || !user.emailVerifiedAt) return;

  const request = await db.query.requests.findFirst({ where: eq(requests.id, id.data) });
  if (!request || request.status !== 'open') return;

  const conversationId = await getOrCreateConversation(request.id, request.clientId, user.id);
  redirect(`/messages/${conversationId}`);
}

export type SendResult = { ok: true; message: ChatMessage } | { ok: false; error: string };

/** Envoie un message depuis le chat. */
export async function sendMessage(conversationId: number, body: string): Promise<SendResult> {
  const user = await requireUser();
  const id = idSchema.safeParse(conversationId);
  const parsed = messageSchema.safeParse({ body });
  if (!id.success) return { ok: false, error: 'Conversation introuvable.' };
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Message invalide.' };

  if (!(await rateLimit('message', user.id)).allowed) {
    return { ok: false, error: 'Vous envoyez des messages trop rapidement. Patientez un instant.' };
  }

  // Il doit participer à la conversation.
  const conversation = await findConversationFor(id.data, user.id);
  if (!conversation) return { ok: false, error: 'Conversation introuvable.' };

  const message = await postMessage(conversation.id, user.id, parsed.data.body);
  emailNewMessage(conversation, message);
  return { ok: true, message };
}

/** Même chose, pour le petit formulaire de l'affichage simplifié. */
export async function sendMessageForm(
  conversationId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const typed = formData.get('body');
  const body = typeof typed === 'string' ? typed : '';
  const result = await sendMessage(conversationId, body);
  if (!result.ok) return { error: result.error, values: { body } };

  revalidatePath(SIMPLE_HOME);
  return { success: 'Votre message est envoyé.' };
}
