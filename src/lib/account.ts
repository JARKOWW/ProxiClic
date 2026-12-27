// Droits RGPD d'un membre : effacer son compte, télécharger ses données.
import { and, eq, inArray, or } from 'drizzle-orm';
import { db } from '@/db';
import {
  authTokens,
  bookings,
  conversations,
  messages,
  rateLimits,
  reports,
  requests,
  reviews,
  users,
} from '@/db/schema';
import { deleteBookings, deleteConversations, deleteRequests, deleteReviews, idsOf } from './cascade';
import { rateLimitsOfEmail } from './rate-limit';

/** Supprime un compte et tout ce qui va avec. Définitif. */
export async function deleteAccountData(userId: number, email: string): Promise<void> {
  await db.transaction(async (tx) => {
    // 1. Signalements : faits par lui, contre lui, ou qui copient un avis écrit ou reçu par lui.
    const hisReviews = tx
      .select({ id: reviews.id })
      .from(reviews)
      .where(or(eq(reviews.authorId, userId), eq(reviews.helperId, userId)));
    await tx
      .delete(reports)
      .where(
        or(
          eq(reports.reporterId, userId),
          eq(reports.reportedId, userId),
          and(eq(reports.type, 'avis'), inArray(reports.targetId, hisReviews)),
        ),
      );

    // 2. Ses demandes, avec leurs rendez-vous, avis et conversations.
    const ownRequests = await tx.select({ id: requests.id }).from(requests).where(eq(requests.clientId, userId));
    await deleteRequests(tx, idsOf(ownRequests));

    // 3. Ses rendez-vous d'aidant chez les autres. Rendez-vous fixé avec lui → la demande redevient ouverte.
    const helperBookings = await tx
      .select({ id: bookings.id, requestId: bookings.requestId, status: bookings.status })
      .from(bookings)
      .where(eq(bookings.helperId, userId));
    const toReopen = helperBookings.filter(({ status }) => status === 'confirmed').map(({ requestId }) => requestId);
    await tx
      .update(requests)
      .set({ status: 'open' })
      .where(and(eq(requests.status, 'booked'), inArray(requests.id, toReopen)));
    await deleteBookings(tx, idsOf(helperBookings));

    // 4. Ses autres conversations et avis.
    const ownConversations = await tx
      .select({ id: conversations.id })
      .from(conversations)
      .where(or(eq(conversations.clientId, userId), eq(conversations.helperId, userId)));
    await deleteConversations(tx, idsOf(ownConversations));
    const ownReviews = await tx
      .select({ id: reviews.id })
      .from(reviews)
      .where(or(eq(reviews.authorId, userId), eq(reviews.helperId, userId)));
    await deleteReviews(tx, idsOf(ownReviews));
    await tx.delete(messages).where(eq(messages.senderId, userId));

    // 5. Compteurs anti-abus, liens envoyés par e-mail, puis le compte.
    await tx.delete(rateLimits).where(rateLimitsOfEmail(email));
    await tx.delete(authTokens).where(eq(authTokens.userId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });
}

/** Toutes les données d'un membre, pour le bouton « Télécharger mes données ». */
export async function exportAccountData(userId: number) {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { passwordHash: false, sessionVersion: false },
  });
  if (!user) return null;

  const [ownRequests, helperBookings, ownConversations, reviewsWritten, reviewsReceived, reportsSent] =
    await Promise.all([
      db.query.requests.findMany({ where: eq(requests.clientId, userId), with: { bookings: true } }),
      db.query.bookings.findMany({
        where: eq(bookings.helperId, userId),
        with: { request: { columns: { title: true } } },
      }),
      db.query.conversations.findMany({
        where: or(eq(conversations.clientId, userId), eq(conversations.helperId, userId)),
        columns: { id: true, requestId: true, createdAt: true },
        with: {
          request: { columns: { title: true } },
          messages: { columns: { senderId: true, body: true, createdAt: true, readAt: true } },
        },
      }),
      db.query.reviews.findMany({ where: eq(reviews.authorId, userId), with: { photos: { columns: { id: true } } } }),
      db.query.reviews.findMany({
        where: eq(reviews.helperId, userId),
        columns: { rating: true, comment: true, tags: true, reply: true, createdAt: true },
      }),
      // Seulement ceux qu'il a envoyés : dire « on vous a signalé » mettrait l'autre membre en danger.
      db.query.reports.findMany({
        where: eq(reports.reporterId, userId),
        columns: { type: true, reason: true, details: true, createdAt: true, handledAt: true },
      }),
    ]);

  // Noms en français : ce fichier est lu par le membre.
  return {
    exportéLe: new Date().toISOString(),
    service: "Proxi'Clic",
    compte: user,
    demandesPubliées: ownRequests,
    propositionsEnTantQuAidant: helperBookings,
    conversations: ownConversations.map((conversation) => ({
      ...conversation,
      messages: conversation.messages.map((message) => ({ ...message, envoyéParMoi: message.senderId === userId })),
    })),
    avisRédigés: reviewsWritten,
    avisReçus: reviewsReceived,
    signalementsEnvoyés: reportsSent,
  };
}
