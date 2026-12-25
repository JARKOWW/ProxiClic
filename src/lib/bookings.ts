// Rendez-vous d'un membre, avec tout ce que la page « Mes rendez-vous » affiche.
import { asc, eq, inArray, or } from 'drizzle-orm';
import { db } from '@/db';
import { bookings, conversations, requests, reviews } from '@/db/schema';

export type BookingDetails = Awaited<ReturnType<typeof listBookings>>[number];

/** Du plus ancien au plus récent. Aidant : ses visites. Demandeur : les visites chez lui. */
export async function listBookings(user: { id: number; role: string }) {
  const ownRequests = db.select({ id: requests.id }).from(requests).where(eq(requests.clientId, user.id));
  const [rows, threads] = await Promise.all([
    db.query.bookings.findMany({
      where: user.role === 'helper' ? eq(bookings.helperId, user.id) : inArray(bookings.requestId, ownRequests),
      with: { helper: true, request: { with: { client: true } } },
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
