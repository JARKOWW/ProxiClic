// Données de la page Administration.
import { and, count, desc, eq, isNotNull, isNull, like, or } from 'drizzle-orm';
import { db } from '@/db';
import { requests, reviews, users } from '@/db/schema';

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
