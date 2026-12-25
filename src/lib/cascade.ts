// Suppressions en chaîne : effacer une demande efface aussi ses rendez-vous, avis, photos et messages.
// On écrit chaque étape au lieu de compter sur la base : rien n'est oublié (RGPD).
import { inArray } from 'drizzle-orm';
import type { db } from '@/db';
import { bookings, conversations, messages, requests, reviewPhotos, reviews } from '@/db/schema';

/** Transaction en cours : tout passe, ou rien ne passe. */
export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** [{ id: 1 }, { id: 2 }] → [1, 2] */
export const idsOf = (rows: { id: number }[]) => rows.map((row) => row.id);

/** Avis → avec leurs photos. */
export async function deleteReviews(tx: Tx, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await tx.delete(reviewPhotos).where(inArray(reviewPhotos.reviewId, ids));
  await tx.delete(reviews).where(inArray(reviews.id, ids));
}

/** Rendez-vous → avec leurs avis. */
export async function deleteBookings(tx: Tx, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await deleteReviews(
    tx,
    idsOf(await tx.select({ id: reviews.id }).from(reviews).where(inArray(reviews.bookingId, ids))),
  );
  await tx.delete(bookings).where(inArray(bookings.id, ids));
}

/** Conversations → avec leurs messages. */
export async function deleteConversations(tx: Tx, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  await tx.delete(messages).where(inArray(messages.conversationId, ids));
  await tx.delete(conversations).where(inArray(conversations.id, ids));
}

/** Demandes → avec leurs rendez-vous et leurs conversations. */
export async function deleteRequests(tx: Tx, ids: number[]): Promise<void> {
  if (ids.length === 0) return;
  const theirBookings = await tx.select({ id: bookings.id }).from(bookings).where(inArray(bookings.requestId, ids));
  const theirConversations = await tx
    .select({ id: conversations.id })
    .from(conversations)
    .where(inArray(conversations.requestId, ids));
  await deleteBookings(tx, idsOf(theirBookings));
  await deleteConversations(tx, idsOf(theirConversations));
  await tx.delete(requests).where(inArray(requests.id, ids));
}
