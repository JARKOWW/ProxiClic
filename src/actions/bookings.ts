'use server';

import { and, eq, inArray, ne } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { bookings, messages, requests, users } from '@/db/schema';
import { afterAction, requireUser, SIMPLE_HOME, UNVERIFIED_EMAIL_ERROR, usesSimpleView } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { getOrCreateConversation } from '@/lib/conversations';
import { formatDateTime, formatDuration, parisToDate } from '@/lib/format';
import { acceptBookingSchema, bookingSchema, fieldErrors, formValues, idSchema, type FormState } from '@/lib/validation';

const MAX_DAYS_AHEAD = 60;

/** Un aidant propose un créneau pour une demande ouverte. */
export async function createBooking(requestId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  if (user.role !== 'helper') {
    return { error: 'Seuls les aidants peuvent proposer un rendez-vous.', values };
  }
  if (!user.emailVerifiedAt) return { error: UNVERIFIED_EMAIL_ERROR, values };

  const id = idSchema.safeParse(requestId);
  const parsed = bookingSchema.safeParse(values);
  if (!id.success) return { error: 'Cette demande est introuvable.', values };
  if (!parsed.success) {
    return { error: 'Veuillez choisir un jour et une heure.', fieldErrors: fieldErrors(parsed.error), values };
  }

  const { date, time, durationMin, message } = parsed.data;
  const scheduledAt = parisToDate(date, time);
  const now = Date.now();
  if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= now) {
    return { error: 'Le rendez-vous doit être fixé à une date à venir.', values };
  }
  if (scheduledAt.getTime() > now + MAX_DAYS_AHEAD * 86_400_000) {
    return { error: `Le rendez-vous doit avoir lieu dans les ${MAX_DAYS_AHEAD} prochains jours.`, values };
  }

  const request = await db.query.requests.findFirst({ where: eq(requests.id, id.data) });
  if (!request || request.status !== 'open') {
    return { error: 'Cette demande n’est plus disponible.', values };
  }

  const existing = await db.query.bookings.findFirst({
    where: and(
      eq(bookings.requestId, request.id),
      eq(bookings.helperId, user.id),
      inArray(bookings.status, ['pending', 'confirmed']),
    ),
    columns: { id: true },
  });
  if (existing) {
    return { error: 'Vous avez déjà proposé un rendez-vous pour cette demande.', values };
  }
  if (!(await rateLimit(`booking:${user.id}`, 20, 86_400_000)).allowed) {
    return { error: 'Vous avez envoyé beaucoup de propositions aujourd’hui. Réessayez demain.', values };
  }

  await db.insert(bookings).values({
    requestId: request.id,
    helperId: user.id,
    scheduledAt,
    durationMin,
    note: message,
  });

  // La proposition ouvre (ou alimente) la conversation avec le demandeur.
  const conversationId = await getOrCreateConversation(request.id, request.clientId, user.id);
  const summary = `📅 Proposition de rendez-vous : ${formatDateTime(scheduledAt)} (${formatDuration(durationMin)}).`;
  await db.insert(messages).values({
    conversationId,
    senderId: user.id,
    body: message ? `${summary}\n\n${message}` : summary,
  });

  revalidatePath('/', 'layout');
  redirect('/rendez-vous?ok=proposition');
}

/** Charge un rendez-vous avec sa demande, ou null si l'identifiant est invalide. */
async function loadBooking(bookingId: number) {
  const id = idSchema.safeParse(bookingId);
  if (!id.success) return null;
  const booking = await db.query.bookings.findFirst({ where: eq(bookings.id, id.data), with: { request: true } });
  return booking ?? null;
}

const UNAVAILABLE_BOOKING_ERROR =
  'Cette proposition n’est plus disponible : elle a été retirée, ou un autre rendez-vous est déjà confirmé. Rechargez la page.';

/**
 * Le demandeur accepte une proposition et indique où il attend l'aidant : elle est confirmée, les autres
 * sont refusées. L'adresse est gardée dans son compte, jamais dans les messages.
 */
export async function acceptBooking(bookingId: number, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const booking = await loadBooking(bookingId);
  if (!booking || booking.request.clientId !== user.id) return { error: UNAVAILABLE_BOOKING_ERROR, values };

  const parsed = acceptBookingSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const confirmed = await db.transaction(async (tx) => {
    // Vérifié dans la transaction : deux acceptations simultanées ne donnent qu'un seul rendez-vous.
    const [accepted] = await tx
      .update(bookings)
      .set({ status: 'confirmed' })
      .where(
        and(
          eq(bookings.id, booking.id),
          eq(bookings.status, 'pending'),
          inArray(
            bookings.requestId,
            tx
              .select({ id: requests.id })
              .from(requests)
              .where(and(eq(requests.id, booking.requestId), eq(requests.status, 'open'))),
          ),
        ),
      )
      .returning({ id: bookings.id });
    if (!accepted) return false;

    await tx.update(users).set({ address: parsed.data.address }).where(eq(users.id, user.id));
    await tx
      .update(bookings)
      .set({ status: 'declined' })
      .where(and(eq(bookings.requestId, booking.requestId), eq(bookings.status, 'pending'), ne(bookings.id, booking.id)));
    await tx.update(requests).set({ status: 'booked' }).where(eq(requests.id, booking.requestId));
    return true;
  });
  if (!confirmed) return { error: UNAVAILABLE_BOOKING_ERROR, values };

  const conversationId = await getOrCreateConversation(booking.requestId, user.id, booking.helperId);
  await db.insert(messages).values({
    conversationId,
    senderId: user.id,
    body: `✅ Rendez-vous confirmé : ${formatDateTime(booking.scheduledAt)}. L’aidant trouvera l’adresse dans sa page « Rendez-vous ».`,
  });

  revalidatePath('/', 'layout');
  redirect(afterAction(user, '/rendez-vous', 'confirme'));
}

/** Le demandeur refuse une proposition en attente. */
export async function declineBooking(bookingId: number): Promise<void> {
  const user = await requireUser();
  const booking = await loadBooking(bookingId);
  if (!booking || booking.request.clientId !== user.id || booking.status !== 'pending') return;

  await db.update(bookings).set({ status: 'declined' }).where(eq(bookings.id, booking.id));
  revalidatePath('/', 'layout');
  // En affichage simplifié, un message confirme clairement le refus.
  if (usesSimpleView(user)) redirect(`${SIMPLE_HOME}?ok=refuse`);
}

/** L'aidant retire sa proposition, ou l'un des deux participants annule un rendez-vous confirmé. */
export async function cancelBooking(bookingId: number): Promise<void> {
  const user = await requireUser();
  const booking = await loadBooking(bookingId);
  if (!booking) return;

  const isHelper = booking.helperId === user.id;
  const isClient = booking.request.clientId === user.id;
  const allowed =
    (booking.status === 'pending' && isHelper) || (booking.status === 'confirmed' && (isHelper || isClient));
  if (!allowed) return;

  await db.transaction(async (tx) => {
    await tx.update(bookings).set({ status: 'cancelled' }).where(eq(bookings.id, booking.id));
    if (booking.status === 'confirmed') {
      // La demande redevient visible pour les autres aidants.
      await tx.update(requests).set({ status: 'open' }).where(eq(requests.id, booking.requestId));
    }
  });

  if (booking.status === 'confirmed') {
    const conversationId = await getOrCreateConversation(booking.requestId, booking.request.clientId, booking.helperId);
    await db.insert(messages).values({
      conversationId,
      senderId: user.id,
      body: `❌ Rendez-vous du ${formatDateTime(booking.scheduledAt)} annulé.`,
    });
  }

  revalidatePath('/', 'layout');
  redirect(afterAction(user, '/rendez-vous', 'annule'));
}

/** L'un des deux participants indique que l'intervention a eu lieu. */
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

  revalidatePath('/', 'layout');
  redirect(afterAction(user, '/rendez-vous', 'termine'));
}
