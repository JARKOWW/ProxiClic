import { and, desc, eq, isNull, or, sql } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Flash } from '@/components/layout/Flash';
import { RequestFilters } from '@/components/requests/RequestFilters';
import { CategoryBadge } from '@/components/ui/badges';
import { EmptyState } from '@/components/ui/EmptyState';
import { db } from '@/db';
import { requests } from '@/db/schema';
import { requireUser, type SessionUser } from '@/lib/auth';
import { CATEGORY_KEYS, type Category } from '@/lib/constants';
import { displayName, excerpt, formatRelative, pluralize } from '@/lib/format';
import { sameCity, samePlace } from '@/lib/text';

export const metadata: Metadata = { title: 'Demandes d’aide' };

type Search = { categorie?: string; ville?: string; ok?: string };

/** Accueil de l'aidant : les demandes ouvertes, dans sa ville ou partout. */
export default async function RequestsFeedPage({ searchParams }: { searchParams: Promise<Search> }) {
  const user = await requireUser();
  if (user.role !== 'helper') redirect('/mes-demandes');

  const { categorie, ville, ok } = await searchParams;
  const category = CATEGORY_KEYS.find((key) => key === categorie);
  const everywhere = ville === 'toutes';
  const rows = await loadOpenRequests(user, category, everywhere);

  return (
    <>
      <Flash code={ok} />
      <h1 className="page-title">Demandes d’aide</h1>
      <p className="page-lead">
        {everywhere
          ? 'Toutes les demandes en attente d’un aidant.'
          : `Les demandes en attente d’un aidant à ${user.city}.`}{' '}
        Celles de votre quartier d’abord, puis de la plus récente à la plus ancienne.
      </p>
      <RequestFilters category={category} everywhere={everywhere} city={user.city} />

      <p className="mt-6 font-bold" role="status">
        {rows.length === 0 ? 'Aucune demande' : `${rows.length} ${pluralize(rows.length, 'demande', 'demandes')}`}
      </p>
      {rows.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="Aucune demande pour le moment">
            <p>Revenez un peu plus tard, ou élargissez votre recherche à toutes les villes.</p>
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
          {rows.map((request) => (
            <RequestCard key={request.id} request={request} user={user} />
          ))}
        </ul>
      )}
    </>
  );
}

// ─── Chargement ───

type OpenRequest = Awaited<ReturnType<typeof loadOpenRequests>>[number];

/** Demandes ouvertes, la plus récente en premier, celles du quartier avant les autres. */
async function loadOpenRequests(user: SessionUser, category: Category | undefined, everywhere: boolean) {
  // Même ville = même code officiel. Code inconnu d'un côté → on compare les noms.
  const sameName = sql`lower(${requests.city}) = lower(${user.city})`;
  const inMyCity = user.cityCode
    ? or(eq(requests.cityCode, user.cityCode), and(isNull(requests.cityCode), sameName))
    : sameName;

  const rows = await db.query.requests.findMany({
    where: and(
      eq(requests.status, 'open'),
      category ? eq(requests.category, category) : undefined,
      everywhere ? undefined : inMyCity,
    ),
    with: { client: true, bookings: { columns: { helperId: true, status: true } } },
    orderBy: desc(requests.createdAt),
  });
  return rows
    .map((row) => ({ ...row, nearby: sameCity(row, user) && samePlace(row.neighborhood, user.neighborhood) }))
    .sort((a, b) => Number(b.nearby) - Number(a.nearby));
}

// ─── Carte ───

function RequestCard({ request, user }: { request: OpenRequest; user: SessionUser }) {
  const alreadyOffered = request.bookings.some(
    (booking) => booking.helperId === user.id && booking.status === 'pending',
  );

  return (
    <li className="card flex flex-col">
      <div className="flex flex-wrap items-center gap-2">
        <CategoryBadge category={request.category} />
        {request.nearby && <span className="badge bg-ok-bg text-ok-ink">Dans votre quartier</span>}
        {alreadyOffered && <span className="badge bg-warn-bg text-warn-ink">Proposition envoyée</span>}
      </div>
      <h2 className="mt-3 text-xl">
        <Link href={`/demandes/${request.id}`} className="hover:text-brand-700 no-underline hover:underline">
          {request.title}
        </Link>
      </h2>
      <p className="text-ink-soft mt-2 flex-1">{excerpt(request.description)}</p>
      <p className="mt-4 text-sm">
        <strong>{displayName(request.client)}</strong> · {request.neighborhood}, {request.city} ·{' '}
        <span className="text-ink-soft">publiée {formatRelative(request.createdAt)}</span>
      </p>
      <Link href={`/demandes/${request.id}`} className="btn btn-secondary mt-4 self-start">
        Voir la demande<span className="sr-only"> : {request.title}</span>
      </Link>
    </li>
  );
}
