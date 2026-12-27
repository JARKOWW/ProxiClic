'use server';
// Rendez-vous : proposer, accepter, refuser, annuler, terminer.
// Chaque étape importante écrit un message dans la conversation et envoie un e-mail à l'autre membre.

import { and, eq, inArray } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { bookings, requests, users } from '@/db/schema';
import { requireUser, UNVERIFIED_EMAIL_ERROR } from '@/lib/auth';
import { WITH_MEMBERS } from '@/lib/bookings';
import { idsOf } from '@/lib/cascade';
import { ACTIVE_BOOKING_STATUSES } from '@/lib/constants';
import { getOrCreateConversation, postMessage } from '@/lib/conversations';
import { fieldErrors, formValues, type FormState } from '@/lib/form';
import { formatDateTime, formatDuration, parisToDate } from '@/lib/format';
import { afterAction, SIMPLE_HOME, usesSimpleView } from '@/lib/navigation';
import { emailCancelled, emailConfirmed, emailDeclined, emailProposal } from '@/lib/notifications';
import { rateLimit } from '@/lib/rate-limit';
import { refreshPages } from '@/lib/refresh';
import { DAY } from '@/lib/time';
import { acceptBookingSchema, bookingSchema, idSchema } from '@/lib/validation';

// ─── Outils ───

const MAX_DAYS_AHEAD = 60;

/** Rendez-vous avec sa demande et ses deux membres. Introuvable → null. */
async function loadBooking(bookingId: number) {
  const id = idSchema.safeParse(bookingId);
  if (!id.success) return null;
  const booking = await db.query.bookings.findFirst({ where: eq(bookings.id, id.data), with: WITH_MEMBERS });
  return booking ?? null;
}

/** Écrit dans la conversation demandeur / aidant de cette demande. */
async function postInConversation(
  request: { id: number; clientId: number },
  helperId: number,
  senderId: number,
  body: string,
) {
  const conversationId = await getOrCreateConversation(request.id, request.clientId, helperId);
  await postMessage(conversationId, senderId, body);
}

// ─── Proposer (aidant) ───

export async function createBooking(requestId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);

  // 1. A-t-il le droit ?
  if (user.role !== 'helper') return { error: 'Seuls les aidants peuvent proposer un rendez-vous.', values };
  if (!user.emailVerifiedAt) return { error: UNVERIFIED_EMAIL_ERROR, values };

  // 2. Le formulaire est-il bon ?
  const id = idSchema.safeParse(requestId);
  if (!id.success) return { error: 'Cette demande est introuvable.', values };
  const parsed = bookingSchema.safeParse(values);
  if (!parsed.success) {
    return { error: 'Veuillez choisir un jour et une heure.', fieldErrors: fieldErrors(parsed.error), values };
  }
  const { date, time, durationMin, message } = parsed.data;

  // 3. La date est-elle à venir, et pas trop loin ?
  const scheduledAt = parisToDate(date, time);
  const now = Date.now();
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= now) {
    return { error: 'Le rendez-vous doit être fixé à une date à venir.', values };
  }
  if (scheduledAt.getTime() > now + MAX_DAYS_AHEAD * DAY) {
    return { error: `Le rendez-vous doit avoir lieu dans les ${MAX_DAYS_AHEAD} prochains jours.`, values };
  }

  // 4. La demande est-elle encore ouverte ? Pas déjà une proposition de lui ?
  const request = await db.query.requests.findFirst({
    where: eq(requests.id, id.data),
    with: { client: true },
  });
  if (!request || request.status !== 'open') return { error: 'Cette demande n’est plus disponible.', values };

  const existing = await db.query.bookings.findFirst({
    where: and(
      eq(bookings.requestId, request.id),
      eq(bookings.helperId, user.id),
      inArray(bookings.status, ACTIVE_BOOKING_STATUSES),
    ),
    columns: { id: true },
  });
  if (existing) return { error: 'Vous avez déjà proposé un rendez-vous pour cette demande.', values };

  if (!(await rateLimit('booking', user.id)).allowed) {
    return { error: 'Vous avez envoyé beaucoup de propositions aujourd’hui. Réessayez demain.', values };
  }

  // 5. Enregistre et prévient le demandeur.
  const [booking] = await db
    .insert(bookings)
    .values({ requestId: request.id, helperId: user.id, scheduledAt, durationMin, note: message })
    .returning();
  const summary = `📅 Proposition de rendez-vous : ${formatDateTime(scheduledAt)} (${formatDuration(durationMin)}).`;
  await postInConversation(request, user.id, user.id, message ? `${summary}\n\n${message}` : summary);
  emailProposal({ ...booking, helper: user, request });

  refreshPages();
  redirect('/rendez-vous?ok=proposition');
}

// ─── Accepter ou refuser (demandeur) ───

const UNAVAILABLE_BOOKING_ERROR =
  'Cette proposition n’est plus disponible : elle a été retirée, ou un autre rendez-vous est déjà confirmé. Rechargez la page.';

/** Accepte une proposition et donne l'adresse. Les autres propositions sont refusées. */
export async function acceptBooking(bookingId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const booking = await loadBooking(bookingId);
  if (!booking || booking.request.clientId !== user.id) return { error: UNAVAILABLE_BOOKING_ERROR, values };

  const parsed = acceptBookingSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const declined = await db.transaction(async (tx) => {
    // Confirme SI la proposition attend toujours ET la demande est encore ouverte.
    // Tout dans la même requête : deux clics en même temps → un seul rendez-vous.
    const stillOpen = tx
      .select({ id: requests.id })
      .from(requests)
      .where(and(eq(requests.id, booking.requestId), eq(requests.status, 'open')));
    const [accepted] = await tx
      .update(bookings)
      .set({ status: 'confirmed' })
      .where(and(eq(bookings.id, booking.id), eq(bookings.status, 'pending'), inArray(bookings.requestId, stillOpen)))
      .returning({ id: bookings.id });
    if (!accepted) return null;

    // Garde l'adresse, refuse les autres propositions, passe la demande en « rendez-vous fixé ».
    await tx.update(users).set({ address: parsed.data.address }).where(eq(users.id, user.id));
    const others = await tx.query.bookings.findMany({
      where: and(eq(bookings.requestId, booking.requestId), eq(bookings.status, 'pending')),
      with: WITH_MEMBERS,
    });
    await tx
      .update(bookings)
      .set({ status: 'declined' })
      .where(inArray(bookings.id, idsOf(others)));
    await tx.update(requests).set({ status: 'booked' }).where(eq(requests.id, booking.requestId));
    return others;
  });
  if (!declined) return { error: UNAVAILABLE_BOOKING_ERROR, values };

  // Jamais l'adresse dans un message : elle y resterait pour toujours.
  await postInConversation(
    booking.request,
    booking.helperId,
    user.id,
    `✅ Rendez-vous confirmé : ${formatDateTime(booking.scheduledAt)}. L’aidant trouvera l’adresse dans sa page « Rendez-vous ».`,
  );
  emailConfirmed(booking);
  emailDeclined(declined);

  refreshPages();
  redirect(afterAction(user, '/rendez-vous', 'confirme'));
}

export async function declineBooking(bookingId: number): Promise<void> {
  const user = await requireUser();
  const booking = await loadBooking(bookingId);
  if (!booking || booking.request.clientId !== user.id || booking.status !== 'pending') return;

  await db.update(bookings).set({ status: 'declined' }).where(eq(bookings.id, booking.id));
  emailDeclined([booking]);
  refreshPages();
  // Affichage simplifié : un message confirme le refus.
  if (usesSimpleView(user)) redirect(`${SIMPLE_HOME}?ok=refuse`);
}

// ─── Annuler ou terminer ───

/** Proposition en attente : l'aidant la retire. Rendez-vous confirmé : l'un ou l'autre l'annule. */
export async function cancelBooking(bookingId: number): Promise<void> {
  const user = await requireUser();
  const booking = await loadBooking(bookingId);
  if (!booking) return;

  const isHelper = booking.helperId === user.id;
  const isClient = booking.request.clientId === user.id;
  const wasConfirmed = booking.status === 'confirmed';
  const allowed = wasConfirmed ? isHelper || isClient : booking.status === 'pending' && isHelper;
  if (!allowed) return;

  await db.transaction(async (tx) => {
    await tx.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, booking.id));
    // Les autres aidants revoient la demande.
    if (wasConfirmed) await tx.update(requests).set({ status: 'open' }).where(eq(requests.id, booking.requestId));
  });

  if (wasConfirmed) {
    const body = `❌ Rendez-vous du ${formatDateTime(booking.scheduledAt)} annulé.`;
    await postInConversation(booking.request, booking.helperId, user.id, body);
  }
  emailCancelled([booking], user.role);

  refreshPages();
  redirect(afterAction(user, '/rendez-vous', 'annule'));
}

/** « La visite a eu lieu » : l'un ou l'autre le dit, seulement après l'heure du rendez-vous. */
export async function completeBooking(bookingId: number): Promise<void> {
  const user = await requireUser();
  const booking = await loadBooking(bookingId);
  if (!booking || booking.status !== 'confirmed') return;
  if (booking.helperId !== user.id && booking.request.clientId !== user.id) return;
  if (booking.scheduledAt.getTime() > Date.now()) return;

  await db.transaction(async (tx) => {
    await tx.update(bookings).set({ status: 'completed' }).where(eq(bookings.id, booking.id));
    await tx.update(requests).set({ status: 'done' }).where(eq(requests.id, booking.requestId));
  });

  refreshPages();
  redirect(afterAction(user, '/rendez-vous', 'termine'));
}
