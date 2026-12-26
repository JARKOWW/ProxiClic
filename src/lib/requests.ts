import { and, inArray, type SQL } from 'drizzle-orm';
import { bookings, requests } from '@/db/schema';
import { idsOf, type Tx } from './cascade';
import { ACTIVE_BOOKING_STATUSES, ACTIVE_REQUEST_STATUSES, type RequestStatus, type Role } from './constants';

/** Qui voit une demande ? Son auteur, les aidants tant qu'elle est ouverte, et ceux qui y ont répondu. */
export function canViewRequest(
  user: { id: number; role: Role },
  request: { clientId: number; status: RequestStatus; bookings: { helperId: number }[] },
): boolean {
  if (request.clientId === user.id) return true;
  const answered = request.bookings.some((booking) => booking.helperId === user.id);
  return user.role === 'helper' && (request.status === 'open' || answered);
}

/** Annule des demandes en cours, avec leurs rendez-vous en cours. `which` = lesquelles. */
export async function cancelActiveRequests(tx: Tx, which: SQL | undefined): Promise<void> {
  const cancelled = await tx
    .update(requests)
    .set({ status: 'cancelled' })
    .where(and(which, inArray(requests.status, ACTIVE_REQUEST_STATUSES)))
    .returning({ id: requests.id });
  if (cancelled.length === 0) return;

  await tx
    .update(bookings)
    .set({ status: 'cancelled' })
    .where(and(inArray(bookings.requestId, idsOf(cancelled)), inArray(bookings.status, ACTIVE_BOOKING_STATUSES)));
}
