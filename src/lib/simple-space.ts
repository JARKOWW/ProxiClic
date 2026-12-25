// Affichage simplifié : charge tout ce que montre la page /mon-espace.
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { conversations, messages, requests, reviews } from '@/db/schema';
import { ACTIVE_REQUEST_STATUSES } from './constants';
import { markConversationRead, unreadByConversation } from './conversations';
import { allHelperStats } from './stats';

/** Derniers messages montrés par conversation. */
const MESSAGES_SHOWN = 3;

export type SimpleSpace = Awaited<ReturnType<typeof loadSimpleSpace>>;

export async function loadSimpleSpace(userId: number) {
  const [{ activeRequests, confirmed, proposals, completed }, threads] = await Promise.all([
    loadRequests(userId),
    loadThreads(userId),
  ]);
  const [withStats, toReview] = await Promise.all([addHelperStats(proposals), withoutReview(completed)]);
  return { activeRequests, confirmed, proposals: withStats, toReview, threads };
}

// ─── Demandes et rendez-vous ───

async function loadRequests(userId: number) {
  const mine = await db.query.requests.findMany({
    where: eq(requests.clientId, userId),
    with: { bookings: { with: { helper: true } } },
    orderBy: desc(requests.createdAt),
  });
  const bookings = mine.flatMap((request) => request.bookings.map((booking) => ({ ...booking, request })));

  return {
    activeRequests: mine.filter((request) => ACTIVE_REQUEST_STATUSES.includes(request.status)),
    confirmed: bookings.filter((booking) => booking.status === 'confirmed').sort(byDate),
    proposals: bookings
      .filter((booking) => booking.status === 'pending' && booking.request.status === 'open')
      .sort(byDate),
    completed: bookings.filter((booking) => booking.status === 'completed'),
  };
}

const byDate = (a: { scheduledAt: Date }, b: { scheduledAt: Date }) =>
  a.scheduledAt.getTime() - b.scheduledAt.getTime();

type Booking = Awaited<ReturnType<typeof loadRequests>>['completed'][number];

/** Ajoute la note et les visites de chaque aidant. */
async function addHelperStats(proposals: Booking[]) {
  if (proposals.length === 0) return [];
  const stats = await allHelperStats();
  return proposals.map((booking) => ({ ...booking, helperStats: stats.get(booking.helperId) }));
}

/** Visites faites, mais pas encore d'avis. */
async function withoutReview(completed: Booking[]) {
  const rows = await db.query.reviews.findMany({
    where: inArray(
      reviews.bookingId,
      completed.map((booking) => booking.id),
    ),
    columns: { bookingId: true },
  });
  const reviewed = new Set(rows.map((row) => row.bookingId));
  return completed.filter((booking) => !reviewed.has(booking.id));
}

// ─── Conversations ───

/** Conversations des demandes en cours, la plus récente en premier. Les afficher = les marquer lues. */
async function loadThreads(userId: number) {
  const [unread, rows] = await Promise.all([
    unreadByConversation(userId),
    db.query.conversations.findMany({
      where: eq(conversations.clientId, userId),
      with: {
        helper: true,
        request: { columns: { status: true } },
        messages: { orderBy: desc(messages.id), limit: MESSAGES_SHOWN },
      },
      orderBy: asc(conversations.id),
    }),
  ]);

  const threads = rows
    .filter((row) => ACTIVE_REQUEST_STATUSES.includes(row.request.status) && row.messages.length > 0)
    .map((row) => ({
      id: row.id,
      helper: row.helper,
      last: row.messages[0],
      messages: row.messages.toReversed(),
      unread: unread.get(row.id) ?? 0,
    }))
    .sort((a, b) => b.last.id - a.last.id);

  const toMark = threads.filter((thread) => thread.unread > 0);
  await Promise.all(toMark.map((thread) => markConversationRead(thread.id, userId)));
  return threads;
}
