'use server';

import { and, eq, inArray, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { bookings, requests, reviewPhotos, reviews, users } from '@/db/schema';
import { deleteAccountData } from '@/lib/account';
import { isAdmin, requireAdmin } from '@/lib/auth';
import { idSchema, type FormState } from '@/lib/validation';

/** Journal des actions de modération (visible dans les logs de l'hébergeur). */
function audit(adminEmail: string, action: string, target: string) {
  console.info(`[admin] ${new Date().toISOString()} ${adminEmail} : ${action} ${target}`);
}

/** Charge un membre ciblé par une action, en refusant de viser son propre compte ou un autre administrateur. */
async function loadTarget(userId: number, adminId: number) {
  const id = idSchema.safeParse(userId);
  if (!id.success || id.data === adminId) return null;
  const target = await db.query.users.findFirst({ where: eq(users.id, id.data) });
  if (!target || isAdmin(target)) return null;
  return target;
}

/**
 * Suspend un compte : il est déconnecté partout et ne peut plus se reconnecter. Ses demandes en cours
 * sont annulées ; ses propositions et rendez-vous en tant qu'aidant aussi (la demande redevient ouverte).
 */
export async function blockUser(userId: number): Promise<void> {
  const admin = await requireAdmin();
  const target = await loadTarget(userId, admin.id);
  if (!target || target.blockedAt) return;

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ blockedAt: new Date(), sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, target.id));

    const ownRequests = await tx
      .update(requests)
      .set({ status: 'cancelled' })
      .where(and(eq(requests.clientId, target.id), inArray(requests.status, ['open', 'booked'])))
      .returning({ id: requests.id });
    if (ownRequests.length) {
      await tx
        .update(bookings)
        .set({ status: 'cancelled' })
        .where(and(inArray(bookings.requestId, ownRequests.map((r) => r.id)), inArray(bookings.status, ['pending', 'confirmed'])));
    }

    const helperBookings = await tx
      .update(bookings)
      .set({ status: 'cancelled' })
      .where(and(eq(bookings.helperId, target.id), inArray(bookings.status, ['pending', 'confirmed'])))
      .returning({ requestId: bookings.requestId });
    if (helperBookings.length) {
      await tx
        .update(requests)
        .set({ status: 'open' })
        .where(and(inArray(requests.id, helperBookings.map((b) => b.requestId)), eq(requests.status, 'booked')));
    }
  });

  audit(admin.email, 'suspension du compte', `n° ${target.id}`);
  revalidatePath('/', 'layout');
}

export async function unblockUser(userId: number): Promise<void> {
  const admin = await requireAdmin();
  const target = await loadTarget(userId, admin.id);
  if (!target?.blockedAt) return;
  await db.update(users).set({ blockedAt: null }).where(eq(users.id, target.id));
  audit(admin.email, 'réactivation du compte', `n° ${target.id}`);
  revalidatePath('/', 'layout');
}

/** Suppression définitive d'un compte et de toutes ses données. Il faut taper SUPPRIMER pour confirmer. */
export async function adminDeleteUser(userId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  if (formData.get('confirm') !== 'SUPPRIMER') return { error: 'Tapez SUPPRIMER en majuscules pour confirmer.' };
  const target = await loadTarget(userId, admin.id);
  if (!target) return { error: 'Ce compte ne peut pas être supprimé.' };

  await deleteAccountData(target.id, target.email);
  audit(admin.email, 'suppression du compte', `n° ${target.id}`);
  revalidatePath('/', 'layout');
  redirect('/admin?ok=compte-supprime-admin');
}

/** Retire un avis (et ses photos). */
export async function deleteReview(reviewId: number): Promise<void> {
  const admin = await requireAdmin();
  const id = idSchema.safeParse(reviewId);
  if (!id.success) return;
  await db.transaction(async (tx) => {
    await tx.delete(reviewPhotos).where(eq(reviewPhotos.reviewId, id.data));
    await tx.delete(reviews).where(eq(reviews.id, id.data));
  });
  audit(admin.email, 'suppression de l’avis', `n° ${id.data}`);
  revalidatePath('/', 'layout');
}

/** Retire une demande (annulée, comme si son auteur l'avait fait). */
export async function adminCancelRequest(requestId: number): Promise<void> {
  const admin = await requireAdmin();
  const id = idSchema.safeParse(requestId);
  if (!id.success) return;
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(requests)
      .set({ status: 'cancelled' })
      .where(and(eq(requests.id, id.data), inArray(requests.status, ['open', 'booked'])))
      .returning({ id: requests.id });
    if (updated.length) {
      await tx
        .update(bookings)
        .set({ status: 'cancelled' })
        .where(and(eq(bookings.requestId, id.data), inArray(bookings.status, ['pending', 'confirmed'])));
    }
  });
  audit(admin.email, 'retrait de la demande', `n° ${id.data}`);
  revalidatePath('/', 'layout');
}
