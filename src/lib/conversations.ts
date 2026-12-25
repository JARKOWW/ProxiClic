// Messagerie : une conversation = une demande + un aidant.
import { and, asc, desc, eq, gt, isNull, ne, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { conversations, messages } from '@/db/schema';

/** Message prêt pour le navigateur (la date devient du texte). */
export type ChatMessage = { id: number; senderId: number; body: string; createdAt: string };

/** Conversations où le membre participe, d'un côté ou de l'autre. */
const isParticipant = (userId: number) => or(eq(conversations.clientId, userId), eq(conversations.helperId, userId));

/** Messages reçus par le membre et pas encore lus. */
const isUnreadBy = (userId: number) => and(ne(messages.senderId, userId), isNull(messages.readAt));

// ─── Une conversation ───

/** Trouve la conversation d'une demande avec un aidant, ou la crée. Renvoie son numéro. */
export async function getOrCreateConversation(requestId: number, clientId: number, helperId: number): Promise<number> {
  await db.insert(conversations).values({ requestId, clientId, helperId }).onConflictDoNothing();
  const row = await db.query.conversations.findFirst({
    where: and(eq(conversations.requestId, requestId), eq(conversations.helperId, helperId)),
    columns: { id: true },
  });
  return row!.id;
}

/** Conversation demandée, seulement si le membre y participe. Sinon undefined. */
export function findConversationFor(conversationId: number, userId: number) {
  return db.query.conversations.findFirst({
    where: and(eq(conversations.id, conversationId), isParticipant(userId)),
    with: { client: true, helper: true, request: true },
  });
}

/** Messages d'une conversation, du plus ancien au plus récent. `afterId` : seulement les nouveaux. */
export async function listMessages(conversationId: number, afterId = 0): Promise<ChatMessage[]> {
  const rows = await db
    .select({ id: messages.id, senderId: messages.senderId, body: messages.body, createdAt: messages.createdAt })
    .from(messages)
    .where(and(eq(messages.conversationId, conversationId), gt(messages.id, afterId)))
    .orderBy(asc(messages.id));
  return rows.map(toChatMessage);
}

/** Ajoute un message. */
export async function postMessage(conversationId: number, senderId: number, body: string): Promise<ChatMessage> {
  const [row] = await db.insert(messages).values({ conversationId, senderId, body }).returning();
  return toChatMessage(row);
}

const toChatMessage = (row: { id: number; senderId: number; body: string; createdAt: Date }): ChatMessage => ({
  id: row.id,
  senderId: row.senderId,
  body: row.body,
  createdAt: row.createdAt.toISOString(),
});

// ─── Lu / non lu ───

export async function markConversationRead(conversationId: number, userId: number): Promise<void> {
  await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(and(eq(messages.conversationId, conversationId), isUnreadBy(userId)));
}

/** Messages non lus, conversation par conversation : numéro → nombre. */
export async function unreadByConversation(userId: number): Promise<Map<number, number>> {
  const rows = await db
    .select({ conversationId: messages.conversationId, count: sql<number>`count(*)` })
    .from(messages)
    .innerJoin(conversations, eq(conversations.id, messages.conversationId))
    .where(and(isParticipant(userId), isUnreadBy(userId)))
    .groupBy(messages.conversationId);
  return new Map(rows.map((row) => [row.conversationId, Number(row.count)]));
}

/** Total des messages non lus (pastille du menu). */
export async function unreadTotal(userId: number): Promise<number> {
  return [...(await unreadByConversation(userId)).values()].reduce((sum, count) => sum + count, 0);
}

// ─── Liste des conversations ───

/** Conversations d'un membre, la plus récente en premier, avec le dernier message et les non lus. */
export async function listConversations(userId: number) {
  const [rows, unread] = await Promise.all([
    db.query.conversations.findMany({
      where: isParticipant(userId),
      with: {
        client: true,
        helper: true,
        request: { columns: { title: true } },
        messages: { orderBy: desc(messages.id), limit: 1 },
      },
    }),
    unreadByConversation(userId),
  ]);

  return rows
    .map((conversation) => {
      const last = conversation.messages[0];
      return {
        id: conversation.id,
        other: conversation.clientId === userId ? conversation.helper : conversation.client,
        requestTitle: conversation.request.title,
        last,
        lastAt: (last?.createdAt ?? conversation.createdAt).getTime(),
        unread: unread.get(conversation.id) ?? 0,
      };
    })
    .sort((a, b) => b.lastAt - a.lastAt);
}
