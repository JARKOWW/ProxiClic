import Link from 'next/link';
import type { SessionUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/constants';
import { formatRelative } from '@/lib/format';
import type { latestOpenRequests } from '@/lib/stats';

type Requests = Awaited<ReturnType<typeof latestOpenRequests>>;

/** « En ce moment dans les quartiers » : dernières demandes ouvertes, sans nom. Caché s'il n'y en a pas. */
export function OpenRequests({ requests, user }: { requests: Requests; user: SessionUser | null }) {
  if (requests.length === 0) return null;
  return (
    <section className="px-3 sm:px-4" aria-labelledby="recentes">
      <div className="bg-brand-100 zoom-in mx-auto max-w-6xl rounded-[2.5rem] px-4 py-16 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow bg-white">
            <span aria-hidden="true" className="bg-brand-700 h-2.5 w-2.5 rounded-full" /> En direct
          </p>
          <h2 id="recentes" className="section-title">
            En ce moment dans les quartiers
          </h2>
          <p className="page-lead text-ink">Des voisins attendent un coup de main. Et si c’était vous ?</p>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {requests.map((request) => (
              <li key={request.id} className="lift card flex flex-col border-0">
                <span
                  aria-hidden="true"
                  className="bg-brand-100 flex h-14 w-14 items-center justify-center rounded-2xl text-3xl"
                >
                  {CATEGORIES[request.category].icon}
                </span>
                <p className="text-brand-700 mt-4 text-sm font-bold tracking-wide uppercase">
                  {CATEGORIES[request.category].label}
                </p>
                <h3 className="mt-1 flex-1 text-xl">{request.title}</h3>
                <p className="text-ink-soft border-line mt-4 border-t pt-3">
                  <span aria-hidden="true">📍 </span>
                  {request.neighborhood}, {request.city} · {formatRelative(request.createdAt)}
                </p>
              </li>
            ))}
          </ul>
          {/* Pas de bouton pour un demandeur : il ne peut pas répondre. */}
          {user?.role !== 'client' && (
            <Link href={user ? '/demandes' : '/inscription?role=helper'} className="btn btn-primary btn-lg mt-10">
              {user ? 'Voir toutes les demandes' : 'Devenir aidant pour y répondre'} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
