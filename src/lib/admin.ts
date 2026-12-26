// Données de la page Administration.
import { and, asc, count, desc, eq, inArray, isNotNull, isNull, like, or } from 'drizzle-orm';
import { db } from '@/db';
import { reports, requests, reviews, users } from '@/db/schema';
import { ACTIVE_REQUEST_STATUSES } from './constants';
import { openReportCount } from './reports';

/** Membres affichés au maximum. Au-delà : il faut chercher. */
export const MEMBERS_SHOWN = 50;
const LATEST_SHOWN = 30;

/** Nombre de membres : total, suspendus, e-mail pas confirmé. */
export async function memberCounts() {
  const countUsers = async (condition?: ReturnType<typeof isNull>) => {
    const [row] = await db.select({ n: count() }).from(users).where(condition);
    return row.n;
  };
  const [total, blocked, unverified] = await Promise.all([
    countUsers(),
    countUsers(isNotNull(users.blockedAt)),
    countUsers(isNull(users.emailVerifiedAt)),
  ]);
  return { total, blocked, unverified };
}

export type AdminMember = Awaited<ReturnType<typeof searchMembers>>[number];

/** Cherche dans le nom, l'e-mail et la ville. Recherche vide = tout le monde. */
export function searchMembers(search: string, onlyBlocked: boolean) {
  const pattern = `%${search}%`;
  const matches = or(
    like(users.email, pattern),
    like(users.firstName, pattern),
    like(users.lastName, pattern),
    like(users.city, pattern),
  );
  return db.query.users.findMany({
    where: and(search ? matches : undefined, onlyBlocked ? isNotNull(users.blockedAt) : undefined),
    columns: { passwordHash: false, sessionVersion: false },
    orderBy: desc(users.createdAt),
    limit: MEMBERS_SHOWN,
  });
}

export const latestReviewsForAdmin = () =>
  db.query.reviews.findMany({
    with: {
      author: { columns: { firstName: true, lastName: true } },
      helper: { columns: { firstName: true, lastName: true } },
      photos: { columns: { id: true } },
    },
    orderBy: desc(reviews.createdAt),
    limit: LATEST_SHOWN,
  });

export const openRequestsForAdmin = () =>
  db.query.requests.findMany({
    where: eq(requests.status, 'open'),
    with: { client: { columns: { firstName: true, lastName: true, email: true } } },
    orderBy: desc(requests.createdAt),
    limit: LATEST_SHOWN,
  });

// ─── Signalements ───

export type AdminReport = Awaited<ReturnType<typeof reportsForAdmin>>['open'][number];

const REPORT_MEMBERS = {
  reporter: { columns: { firstName: true, lastName: true, email: true } },
  reported: {
    columns: { id: true, firstName: true, lastName: true, email: true, emailVerifiedAt: true, blockedAt: true },
  },
} as const;

/** À traiter : du plus ancien au plus récent. Traités : les derniers. */
export async function reportsForAdmin() {
  const [openTotal, open, handled] = await Promise.all([
    openReportCount(),
    db.query.reports.findMany({
      where: isNull(reports.handledAt),
      with: REPORT_MEMBERS,
      orderBy: asc(reports.createdAt),
      limit: LATEST_SHOWN,
    }),
    db.query.reports.findMany({
      where: isNotNull(reports.handledAt),
      with: REPORT_MEMBERS,
      orderBy: desc(reports.handledAt),
      limit: LATEST_SHOWN,
    }),
  ]);

  // Avis et demandes encore en ligne : eux seuls ont un bouton « Retirer ».
  const idsOfType = (type: 'avis' | 'demande') =>
    open.filter((report) => report.type === type).map((report) => report.targetId);
  const [onlineReviews, onlineRequests] = await Promise.all([
    db
      .select({ id: reviews.id })
      .from(reviews)
      .where(inArray(reviews.id, idsOfType('avis'))),
    db
      .select({ id: requests.id })
      .from(requests)
      .where(and(inArray(requests.id, idsOfType('demande')), inArray(requests.status, ACTIVE_REQUEST_STATUSES))),
  ]);
  const online = new Set([
    ...onlineReviews.map((review) => `avis:${review.id}`),
    ...onlineRequests.map((request) => `demande:${request.id}`),
  ]);

  return {
    openTotal,
    open: open.map((report) => ({ ...report, removable: online.has(`${report.type}:${report.targetId}`) })),
    handled: handled.map((report) => ({ ...report, removable: false })),
  };
}
