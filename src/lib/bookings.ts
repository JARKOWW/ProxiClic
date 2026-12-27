// Rendez-vous d'un membre.
import { and, asc, eq, inArray, or } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, conversations, requests, reviews } from '@/db/schema';
import { ACTIVE_BOOKING_STATUSES } from './constants';

type Who = { id: number; role: string };

/** Rendez-vous avec ses deux membres. */
export const WITH_MEMBERS = { helper: true, request: { with: { client: true } } } as const;

/** Aidant : ses visites. Demandeur : les visites chez lui. */
const bookingsOf = (user: Who) =>
  user.role === 'helper'
    ? eq(bookings.helperId, user.id)
    : inArray(bookings.requestId, db.select({ id: requests.id }).from(requests).where(eq(requests.clientId, user.id)));

/** En attente ou confirmés. À lire AVANT de suspendre ou supprimer un compte, pour prévenir les autres. */
export const activeBookingsOf = (user: Who) =>
  db.query.bookings.findMany({
    where: and(bookingsOf(user), inArray(bookings.status, ACTIVE_BOOKING_STATUSES)),
    with: WITH_MEMBERS,
  });

export type BookingDetails = Awaited<ReturnType<typeof listBookings>>[number];

/** Tout ce que la page « Mes rendez-vous » affiche, du plus ancien au plus récent. */
export async function listBookings(user: Who) {
  const [rows, threads] = await Promise.all([
    db.query.bookings.findMany({
      where: bookingsOf(user),
      with: WITH_MEMBERS,
      orderBy: asc(bookings.scheduledAt),
    }),
    db.query.conversations.findMany({
      where: or(eq(conversations.clientId, user.id), eq(conversations.helperId, user.id)),
      columns: { id: true, requestId: true, helperId: true },
    }),
  ]);
  const reviewRows = await db.query.reviews.findMany({
    where: inArray(
      reviews.bookingId,
      rows.map((row) => row.id),
    ),
    // Numéros des photos seulement : les images sont lourdes.
    with: { photos: { columns: { id: true } } },
  });

  return rows.map((booking) => ({
    ...booking,
    review: reviewRows.find((review) => review.bookingId === booking.id),
    conversationId: threads.find(
      (thread) => thread.requestId === booking.requestId && thread.helperId === booking.helperId,
    )?.id,
  }));
}
