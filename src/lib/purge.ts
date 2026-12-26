// Grand ménage quotidien : efface les données trop vieilles (durées dans lib/legal.ts → RETENTION).
// Lancé par Vercel (/api/cron/purge) ou à la main (npm run db:purge).
import { and, eq, isNull, lt, or } from 'drizzle-orm';
import { db } from '@/db';
import { authTokens, rateLimits, reports, requests, users } from '@/db/schema';
import { deleteAccountData } from './account';
import { deleteRequests, idsOf } from './cascade';
import { RETENTION } from './legal';
import { DAY } from './time';

export async function runPurge() {
  const now = Date.now();
  const daysAgo = (days: number) => new Date(now - days * DAY);

  // 1. Comptes : plus de connexion depuis 3 ans, ou e-mail jamais confirmé.
  const inactiveSince = daysAgo(RETENTION.inactiveAccountYears * 365);
  const unverifiedSince = daysAgo(RETENTION.unverifiedAccountDays);
  const oldAccounts = await db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(
      or(
        lt(users.lastLoginAt, inactiveSince),
        and(isNull(users.lastLoginAt), lt(users.createdAt, inactiveSince)),
        and(isNull(users.emailVerifiedAt), lt(users.createdAt, unverifiedSince)),
      ),
    );
  for (const user of oldAccounts) await deleteAccountData(user.id, user.email);

  // 2. Demandes annulées depuis longtemps.
  const cancelledSince = daysAgo(RETENTION.cancelledRequestMonths * 30);
  const oldRequests = await db
    .select({ id: requests.id })
    .from(requests)
    .where(and(eq(requests.status, 'cancelled'), lt(requests.createdAt, cancelledSince)));
  await db.transaction((tx) => deleteRequests(tx, idsOf(oldRequests)));

  // 3. Signalements traités depuis longtemps.
  await db.delete(reports).where(lt(reports.handledAt, daysAgo(RETENTION.handledReportMonths * 30)));

  // 4. Liens et compteurs périmés.
  await db.delete(authTokens).where(lt(authTokens.expiresAt, new Date(now)));
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));

  return { accounts: oldAccounts.length, requests: oldRequests.length };
}
