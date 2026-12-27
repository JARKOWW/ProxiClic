'use server';
// Modération (page /admin) : comptes, avis, demandes, signalements.

import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { bookings, reports, requests, users } from '@/db/schema';
import { deleteAccountData } from '@/lib/account';
import { isAdmin, requireAdmin } from '@/lib/auth';
import { activeBookingsOf } from '@/lib/bookings';
import { deleteReviews } from '@/lib/cascade';
import { ACTIVE_BOOKING_STATUSES } from '@/lib/constants';
import type { FormState } from '@/lib/form';
import { emailCancelled } from '@/lib/notifications';
import { refreshPages } from '@/lib/refresh';
import { cancelActiveRequests } from '@/lib/requests';
import { idSchema } from '@/lib/validation';

// ─── Outils ───

/** Trace dans les journaux de l'hébergeur : qui a fait quoi. */
function audit(admin: { email: string }, action: string, targetId: number) {
  console.info(`[admin] ${new Date().toISOString()} ${admin.email} : ${action} n° ${targetId}`);
}

/** Membre visé. Soi-même ou un autre admin → null : interdit. */
async function loadTarget(userId: number, adminId: number) {
  const id = idSchema.safeParse(userId);
  if (!id.success || id.data === adminId) return null;
  const target = await db.query.users.findFirst({ where: eq(users.id, id.data) });
  return target && !isAdmin(target) ? target : null;
}

// ─── Comptes ───

/** Suspend : déconnecté partout, ne peut plus revenir, tout ce qu'il a en cours est annulé. */
export async function blockUser(userId: number): Promise<void> {
  const admin = await requireAdmin();
  const target = await loadTarget(userId, admin.id);
  if (!target || target.blockedAt) return;
  const affected = await activeBookingsOf(target);

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ blockedAt: new Date(), sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, target.id));

    // Demandeur : ses demandes sont annulées.
    await cancelActiveRequests(tx, eq(requests.clientId, target.id));

    // Aidant : ses rendez-vous sont annulés, les demandes redeviennent ouvertes.
    const helperBookings = await tx
      .update(bookings)
      .set({ status: 'cancelled' })
      .where(and(eq(bookings.helperId, target.id), inArray(bookings.status, ACTIVE_BOOKING_STATUSES)))
      .returning({ requestId: bookings.requestId });
    const requestIds = helperBookings.map((booking) => booking.requestId);
    await tx
      .update(requests)
      .set({ status: 'open' })
      .where(and(inArray(requests.id, requestIds), eq(requests.status, 'booked')));
  });

  emailCancelled(affected, target.role);
  audit(admin, 'suspension du compte', target.id);
  refreshPages();
}

export async function unblockUser(userId: number): Promise<void> {
  const admin = await requireAdmin();
  const target = await loadTarget(userId, admin.id);
  if (!target?.blockedAt) return;

  await db.update(users).set({ blockedAt: null }).where(eq(users.id, target.id));
  audit(admin, 'réactivation du compte', target.id);
  refreshPages();
}

/** Supprime un compte et toutes ses données. Définitif : il faut taper SUPPRIMER. */
export async function adminDeleteUser(userId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  if (formData.get('confirm') !== 'SUPPRIMER') return { error: 'Tapez SUPPRIMER en majuscules pour confirmer.' };
  const target = await loadTarget(userId, admin.id);
  if (!target) return { error: 'Ce compte ne peut pas être supprimé.' };

  const affected = await activeBookingsOf(target);
  await deleteAccountData(target.id, target.email);
  emailCancelled(affected, target.role);
  audit(admin, 'suppression du compte', target.id);
  refreshPages();
  redirect('/admin?ok=compte-supprime-admin');
}

// ─── Avis et demandes ───

/** Supprime un avis et ses photos. */
export async function deleteReview(reviewId: number): Promise<void> {
  const admin = await requireAdmin();
  const id = idSchema.safeParse(reviewId);
  if (!id.success) return;

  await db.transaction((tx) => deleteReviews(tx, [id.data]));
  audit(admin, 'suppression de l’avis', id.data);
  refreshPages();
}

/** Retire une demande : annulée, comme si son auteur l'avait fait. */
export async function adminCancelRequest(requestId: number): Promise<void> {
  const admin = await requireAdmin();
  const id = idSchema.safeParse(requestId);
  if (!id.success) return;

  emailCancelled(await db.transaction((tx) => cancelActiveRequests(tx, eq(requests.id, id.data))), 'client');
  audit(admin, 'retrait de la demande', id.data);
  refreshPages();
}

// ─── Signalements ───

/** « Marquer comme traité ». Effacé plus tard par lib/purge.ts. */
export async function closeReport(reportId: number): Promise<void> {
  const admin = await requireAdmin();
  const id = idSchema.safeParse(reportId);
  if (!id.success) return;

  const closed = await db
    .update(reports)
    .set({ handledAt: new Date() })
    .where(and(eq(reports.id, id.data), isNull(reports.handledAt)))
    .returning({ id: reports.id });
  if (closed.length === 0) return;
  audit(admin, 'traitement du signalement', id.data);
  refreshPages();
}
