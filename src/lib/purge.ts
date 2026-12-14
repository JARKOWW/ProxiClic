import { and, eq, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import { authTokens, bookings, conversations, messages, rateLimits, requests, reviewPhotos, reviews, users } from '@/db/schema';
import { deleteAccountData } from './account';
import { RETENTION } from './legal';

/**
 * Applique les durées de conservation annoncées dans la politique de confidentialité (src/lib/legal.ts) :
 * - comptes sans connexion depuis RETENTION.inactiveAccountYears ans : supprimés avec toutes leurs données ;
 * - comptes dont l'adresse e-mail n'a jamais été confirmée, après RETENTION.unverifiedAccountDays jours ;
 * - demandes annulées depuis plus de RETENTION.cancelledRequestMonths mois ;
 * - liens envoyés par e-mail expirés et compteurs de limitation expirés.
 *
 * Lancée chaque jour : par la tâche planifiée de Vercel (/api/cron/purge) ou par `npm run db:purge` sur un serveur.
 */
export async function runPurge() {
  const now = Date.now();

  const accountLimit = new Date(now - RETENTION.inactiveAccountYears * 365 * 86_400_000);
  const unverifiedLimit = new Date(now - RETENTION.unverifiedAccountDays * 86_400_000);
  const expiredAccounts = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(
      or(
        lt(users.lastLoginAt, accountLimit),
        and(isNull(users.lastLoginAt), lt(users.createdAt, accountLimit)),
        and(isNull(users.emailVerifiedAt), lt(users.createdAt, unverifiedLimit)),
      ),
    );
  for (const user of expiredAccounts) await deleteAccountData(user.id, user.email);

  const requestLimit = new Date(now - RETENTION.cancelledRequestMonths * 30 * 86_400_000);
  const oldRequests = (
    await db
      .select({ id: requests.id })
      .from(requests)
      .where(and(eq(requests.status, 'cancelled'), lt(requests.createdAt, requestLimit)))
  ).map((r) => r.id);
  if (oldRequests.length) {
    await db.transaction(async (tx) => {
      const bookingIds = (await tx.select({ id: bookings.id }).from(bookings).where(inArray(bookings.requestId, oldRequests))).map((b) => b.id);
      if (bookingIds.length) {
        const reviewIds = (await tx.select({ id: reviews.id }).from(reviews).where(inArray(reviews.bookingId, bookingIds))).map((r) => r.id);
        if (reviewIds.length) {
          await tx.delete(reviewPhotos).where(inArray(reviewPhotos.reviewId, reviewIds));
          await tx.delete(reviews).where(inArray(reviews.id, reviewIds));
        }
        await tx.delete(bookings).where(inArray(bookings.id, bookingIds));
      }
      const conversationIds = (
        await tx.select({ id: conversations.id }).from(conversations).where(inArray(conversations.requestId, oldRequests))
      ).map((c) => c.id);
      if (conversationIds.length) {
        await tx.delete(messages).where(inArray(messages.conversationId, conversationIds));
        await tx.delete(conversations).where(inArray(conversations.id, conversationIds));
      }
      await tx.delete(requests).where(inArray(requests.id, oldRequests));
    });
  }

  await db.delete(authTokens).where(lt(authTokens.expiresAt, new Date(now)));
  await db.delete(rateLimits).where(sql`${rateLimits.resetAt} < ${now}`);

  return { accounts: expiredAccounts.length, requests: oldRequests.length };
}
