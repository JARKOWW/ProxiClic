import { and, count, desc, eq, isNotNull, isNull, like, or } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { adminCancelRequest, blockUser, deleteReview, unblockUser } from '@/actions/admin';
import { AdminDeleteUser } from '@/components/AdminDeleteUser';
import { SubmitButton } from '@/components/SubmitButton';
import { Notice } from '@/components/ui';
import { db } from '@/db';
import { requests, reviews, users } from '@/db/schema';
import { isAdmin, requireAdmin } from '@/lib/auth';
import { ROLE_NAMES } from '@/lib/constants';
import { formatDate, formatRelative } from '@/lib/format';

export const metadata: Metadata = { title: 'Administration', robots: { index: false } };

const PAGE_SIZE = 50;

/** Espace de modération, réservé aux adresses listées dans ADMIN_EMAILS. */
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ q?: string; ok?: string; vue?: string }> }) {
  await requireAdmin();
  const { q = '', ok, vue } = await searchParams;
  const search = q.trim().slice(0, 100);
  // Recherche réservée aux administrateurs : les jokers % et _ éventuels sont sans conséquence.
  const pattern = `%${search}%`;
  const onlyBlocked = vue === 'suspendus';

  const [members, [totals], [blockedCount], [unverifiedCount], latestReviews, openRequests] = await Promise.all([
    db.query.users.findMany({
      where: and(
        search
          ? or(like(users.email, pattern), like(users.firstName, pattern), like(users.lastName, pattern), like(users.city, pattern))
          : undefined,
        onlyBlocked ? isNotNull(users.blockedAt) : undefined,
      ),
      columns: { passwordHash: false, sessionVersion: false },
      orderBy: desc(users.createdAt),
      limit: PAGE_SIZE,
    }),
    db.select({ n: count() }).from(users),
    db.select({ n: count() }).from(users).where(isNotNull(users.blockedAt)),
    db.select({ n: count() }).from(users).where(isNull(users.emailVerifiedAt)),
    db.query.reviews.findMany({
      with: {
        author: { columns: { firstName: true, lastName: true } },
        helper: { columns: { firstName: true, lastName: true } },
        photos: { columns: { id: true } },
      },
      orderBy: desc(reviews.createdAt),
      limit: 30,
    }),
    db.query.requests.findMany({
      where: eq(requests.status, 'open'),
      with: { client: { columns: { firstName: true, lastName: true, email: true } } },
      orderBy: desc(requests.createdAt),
      limit: 30,
    }),
  ]);

  return (
    <>
      {ok === 'compte-supprime-admin' && (
        <div className="mb-6">
          <Notice>Le compte et toutes ses données ont été supprimés.</Notice>
        </div>
      )}
      <h1 className="page-title">Administration</h1>
      <p className="page-lead">
        {totals.n} membres, dont {blockedCount.n} suspendus et {unverifiedCount.n} sans adresse e-mail confirmée. Chaque
        action est enregistrée dans les journaux du serveur.
      </p>

      <section aria-labelledby="membres" className="mt-10">
        <h2 id="membres" className="text-3xl">
          Membres
        </h2>
        <form className="mt-4 flex flex-wrap items-end gap-3" role="search">
          <label className="min-w-60 flex-1">
            <span className="label">Rechercher (nom, e-mail, ville)</span>
            <input name="q" defaultValue={search} className="input" />
          </label>
          <label className="flex min-h-12 items-center gap-2 font-bold">
            <input type="checkbox" name="vue" value="suspendus" defaultChecked={onlyBlocked} className="h-5 w-5" />
            Suspendus seulement
          </label>
          <button type="submit" className="btn btn-primary">
            Rechercher
          </button>
        </form>
        <p className="text-ink-soft mt-3 text-sm">
          {members.length === PAGE_SIZE ? `Les ${PAGE_SIZE} plus récents sont affichés : affinez la recherche.` : `${members.length} résultat(s).`}
        </p>
        <ul className="mt-4 space-y-3">
          {members.map((member) => {
            const name = `${member.firstName} ${member.lastName}`;
            const protectedAccount = isAdmin(member);
            return (
              <li key={member.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-bold">
                      {name}{' '}
                      <span className="text-ink-soft text-base font-normal">
                        · {ROLE_NAMES[member.role]} · {member.neighborhood}, {member.city}
                      </span>
                    </p>
                    <p className="break-all">{member.email}</p>
                    <p className="text-ink-soft text-sm">
                      N° {member.id} · inscrit le {formatDate(member.createdAt)} · dernière connexion :{' '}
                      {member.lastLoginAt ? formatRelative(member.lastLoginAt) : 'jamais'}
                      {member.role === 'helper' && (
                        <>
                          {' · '}
                          <Link href={`/aidants/${member.id}`} className="link">
                            profil public
                          </Link>
                        </>
                      )}
                    </p>
                    <p className="mt-2 flex flex-wrap gap-2">
                      {!member.emailVerifiedAt && <span className="badge bg-warn-bg text-warn-ink">E-mail non confirmé</span>}
                      {member.blockedAt && (
                        <span className="badge bg-brand-700 text-white">Suspendu le {formatDate(member.blockedAt)}</span>
                      )}
                      {protectedAccount && <span className="badge bg-mute-bg text-mute-ink">Administrateur</span>}
                    </p>
                  </div>
                  {!protectedAccount && (
                    <form action={(member.blockedAt ? unblockUser : blockUser).bind(null, member.id)}>
                      <SubmitButton
                        className="btn btn-quiet min-h-10 py-1.5 text-sm"
                        confirm={
                          member.blockedAt
                            ? undefined
                            : `Suspendre le compte de ${name} ? Ses demandes et rendez-vous en cours seront annulés.`
                        }
                      >
                        {member.blockedAt ? 'Réactiver' : 'Suspendre'}
                      </SubmitButton>
                    </form>
                  )}
                </div>
                {!protectedAccount && <AdminDeleteUser userId={member.id} name={name} />}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="avis-admin" className="mt-14">
        <h2 id="avis-admin" className="text-3xl">
          Derniers avis
        </h2>
        <ul className="mt-4 space-y-3">
          {latestReviews.map((review) => (
            <li key={review.id} className="card flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0 flex-1">
                <p className="font-bold">
                  {'★'.repeat(review.rating)} · {review.author.firstName} {review.author.lastName} → {review.helper.firstName}{' '}
                  {review.helper.lastName}
                </p>
                {review.comment && <p className="mt-1">{review.comment}</p>}
                {review.reply && <p className="text-ink-soft mt-1 text-sm">Réponse : {review.reply}</p>}
                <p className="text-ink-soft mt-1 text-sm">
                  N° {review.id} · {formatDate(review.createdAt)}
                  {review.photos.length > 0 && ` · ${review.photos.length} photo(s)`}
                </p>
              </div>
              <form action={deleteReview.bind(null, review.id)}>
                <SubmitButton className="btn btn-quiet min-h-10 py-1.5 text-sm" confirm="Retirer cet avis et ses photos ?">
                  Retirer
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="demandes-admin" className="mt-14">
        <h2 id="demandes-admin" className="text-3xl">
          Demandes ouvertes
        </h2>
        <ul className="mt-4 space-y-3">
          {openRequests.map((request) => (
            <li key={request.id} className="card flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{request.title}</p>
                <p className="mt-1 line-clamp-3">{request.description}</p>
                <p className="text-ink-soft mt-1 text-sm">
                  N° {request.id} · {request.client.firstName} {request.client.lastName} ({request.client.email}) ·{' '}
                  {request.neighborhood}, {request.city} · {formatRelative(request.createdAt)}
                </p>
              </div>
              <form action={adminCancelRequest.bind(null, request.id)}>
                <SubmitButton className="btn btn-quiet min-h-10 py-1.5 text-sm" confirm="Retirer cette demande ?">
                  Retirer
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
