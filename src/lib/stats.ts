// Chiffres, notes et avis affichés sur l'accueil et sur le profil des aidants.
import { and, count, countDistinct, desc, eq, isNotNull, isNull, like, sql } from 'drizzle-orm';
import { cache } from 'react';
import { db } from '@/db';
import { bookings, requests, reviews, users } from '@/db/schema';
import { DEMO_EMAIL_DOMAIN } from './constants';

// ─── Visites et note de chaque aidant ───

export type HelperStats = { completed: number; reviewCount: number; average: number | null };

/** Aidant qui débute : rien encore. */
export const NO_STATS: HelperStats = { completed: 0, reviewCount: 0, average: null };

/** Numéro d'aidant → visites effectuées, nombre d'avis, note moyenne. */
export async function allHelperStats(): Promise<Map<number, HelperStats>> {
  const [done, rated] = await Promise.all([
    db
      .select({ helperId: bookings.helperId, n: count() })
      .from(bookings)
      .where(eq(bookings.status, 'completed'))
      .groupBy(bookings.helperId),
    db
      .select({ helperId: reviews.helperId, n: count(), average: sql<number>`avg(${reviews.rating})` })
      .from(reviews)
      .groupBy(reviews.helperId),
  ]);

  const stats = new Map<number, HelperStats>();
  for (const row of done) stats.set(row.helperId, { ...NO_STATS, completed: row.n });
  for (const row of rated) {
    const known = stats.get(row.helperId) ?? NO_STATS;
    stats.set(row.helperId, { ...known, reviewCount: row.n, average: Number(row.average) });
  }
  return stats;
}

export async function helperStats(helperId: number): Promise<HelperStats> {
  return (await allHelperStats()).get(helperId) ?? NO_STATS;
}

// ─── Avis ───

/** Ce qu'on montre avec un avis : prénom et quartier de l'auteur, numéros des photos, demande concernée. */
const REVIEW_DETAILS = {
  author: { columns: { firstName: true, lastName: true, neighborhood: true } },
  photos: { columns: { id: true } },
  booking: { with: { request: { columns: { title: true, category: true } } } },
} as const;

/** Derniers avis avec un commentaire. Pas ceux d'un aidant suspendu. */
export function latestReviews(limit: number) {
  return db.query.reviews.findMany({
    where: and(
      isNotNull(reviews.comment),
      sql`${reviews.helperId} not in (select id from users where blocked_at is not null)`,
    ),
    with: { ...REVIEW_DETAILS, helper: { columns: { id: true, firstName: true, lastName: true } } },
    orderBy: desc(reviews.createdAt),
    limit,
  });
}

// ─── Profil public d'un aidant ───

/** Colonnes visibles par tous. Jamais l'e-mail, le téléphone ou l'adresse. */
const PUBLIC_COLUMNS = {
  id: true,
  firstName: true,
  lastName: true,
  neighborhood: true,
  city: true,
  bio: true,
  skills: true,
  createdAt: true,
} as const;

export type HelperProfile = NonNullable<Awaited<ReturnType<typeof helperProfile>>>;

/** Tout le profil public. Inconnu, pas aidant ou suspendu → null. */
export async function helperProfile(helperId: number) {
  const helper = await db.query.users.findFirst({
    where: and(eq(users.id, helperId), eq(users.role, 'helper'), isNull(users.blockedAt)),
    columns: PUBLIC_COLUMNS,
  });
  if (!helper) return null;

  const [stats, reviewRows] = await Promise.all([
    helperStats(helperId),
    db.query.reviews.findMany({
      where: eq(reviews.helperId, helperId),
      with: REVIEW_DETAILS,
      orderBy: desc(reviews.createdAt),
    }),
  ]);

  // Combien de 5 étoiles, de 4 étoiles…
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviewRows.filter((review) => review.rating === stars).length,
  }));

  // Combien de fois chaque compliment a été reçu.
  const tagCounts = new Map<string, number>();
  for (const review of reviewRows) {
    for (const tag of review.tags?.split(',') ?? []) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
  }

  return { helper, stats, reviews: reviewRows, distribution, tagCounts };
}

// ─── Page d'accueil ───

/** Podium : le plus de visites d'abord, puis la meilleure note. */
export async function topHelpers(limit: number) {
  const [stats, helpers] = await Promise.all([
    allHelperStats(),
    db.query.users.findMany({
      where: and(eq(users.role, 'helper'), isNull(users.blockedAt)),
      columns: PUBLIC_COLUMNS,
    }),
  ]);

  return helpers
    .map((helper) => ({ ...helper, stats: stats.get(helper.id) ?? NO_STATS }))
    .filter((helper) => helper.stats.completed > 0)
    .sort((a, b) => b.stats.completed - a.stats.completed || (b.stats.average ?? 0) - (a.stats.average ?? 0))
    .slice(0, limit);
}

/** Chiffres clés. */
export async function communityStats() {
  const [[members], [done], [rating], [areas]] = await Promise.all([
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(bookings).where(eq(bookings.status, 'completed')),
    db.select({ n: count(), average: sql<number | null>`avg(${reviews.rating})` }).from(reviews),
    db.select({ n: countDistinct(users.neighborhood) }).from(users),
  ]);
  return {
    members: members.n,
    completed: done.n,
    reviewCount: rating.n,
    average: rating.average === null ? null : Number(rating.average),
    neighborhoods: areas.n,
  };
}

/** Dernières demandes ouvertes. Page publique : pas de nom, pas de description. */
export function latestOpenRequests(limit: number) {
  return db
    .select({
      id: requests.id,
      title: requests.title,
      category: requests.category,
      neighborhood: requests.neighborhood,
      city: requests.city,
      createdAt: requests.createdAt,
    })
    .from(requests)
    .where(eq(requests.status, 'open'))
    .orderBy(desc(requests.createdAt))
    .limit(limit);
}

// ─── Bandeau « Site de démonstration » ───

/** Il reste des comptes fictifs (@example.fr) ? Alors la loi demande de le dire (faux avis). */
export const hasDemoData = cache(async (): Promise<boolean> => {
  const row = await db.query.users.findFirst({
    where: like(users.email, `%${DEMO_EMAIL_DOMAIN}`),
    columns: { id: true },
  });
  return !!row;
});
