import Link from 'next/link';
import { displayName, formatRating, pluralize } from '@/lib/format';
import { gradeFor } from '@/lib/grades';
import type { topHelpers } from '@/lib/stats';

type Helper = Awaited<ReturnType<typeof topHelpers>>[number];

/** Podium des aidants. Caché tant que personne n'a fait de visite. */
export function TopHelpers({ helpers }: { helpers: Helper[] }) {
  if (helpers.length === 0) return null;
  return (
    <section className="container-page py-20" aria-labelledby="aidants">
      <p className="eyebrow">
        <span aria-hidden="true">🏅</span> Le podium
      </p>
      <h2 id="aidants" className="section-title">
        Les aidants <span className="marker">à l’honneur</span>
      </h2>
      <p className="page-lead">Ceux qui ont rendu le plus de services à leurs voisins.</p>
      <ol className="mt-12 grid gap-x-5 gap-y-14 md:grid-cols-3">
        {helpers.map((helper, index) => (
          <HelperCard key={helper.id} helper={helper} rank={index + 1} />
        ))}
      </ol>
    </section>
  );
}

/** Le premier a une carte rouge, les autres une carte blanche. */
function HelperCard({ helper, rank }: { helper: Helper; rank: number }) {
  const first = rank === 1;
  const { completed, average } = helper.stats;
  const grade = gradeFor(completed);

  return (
    <li
      className={`lift relative flex flex-col rounded-3xl p-6 pt-14 ${
        first ? 'bg-brand-700 shadow-pop text-white' : 'border-line shadow-soft border bg-white'
      }`}
    >
      {/* Avatar et numéro */}
      <span
        aria-hidden="true"
        className={`font-display absolute -top-10 left-6 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white text-3xl font-extrabold ${
          first ? 'text-brand-700 bg-brand-100' : 'bg-brand-700 text-white'
        }`}
      >
        {helper.firstName.charAt(0)}
      </span>
      <span className="font-display text-brand-200 absolute top-4 right-5 text-5xl leading-none font-extrabold">
        <span className="sr-only">Numéro </span>#{rank}
      </span>

      {/* Nom, lieu, grade */}
      <h3 className="text-2xl">{displayName(helper)}</h3>
      <p className={first ? 'text-brand-100' : 'text-ink-soft'}>
        {helper.neighborhood}, {helper.city}
      </p>
      <p className="mt-4">
        <span className={`badge ${first ? 'text-brand-900 bg-white' : 'bg-brand-100 text-brand-900'}`}>
          <span aria-hidden="true">{grade.icon}</span>
          {grade.name}
        </span>
      </p>

      {/* Note et visites */}
      <p className="mt-3 flex flex-wrap items-center gap-2">
        {average !== null && (
          <span
            className={`badge ${first ? 'bg-brand-900 text-white' : 'bg-warn-bg text-warn-ink'}`}
            role="img"
            aria-label={`Note : ${formatRating(average)} sur 5`}
          >
            ★ {formatRating(average)}
          </span>
        )}
        <span>
          <strong>{completed}</strong> {pluralize(completed, 'intervention', 'interventions')}
        </span>
      </p>

      {/* Présentation */}
      {helper.bio && <p className="mt-4 flex-1">{helper.bio}</p>}
      {helper.skills && <p className={`mt-4 text-sm ${first ? 'text-brand-100' : 'text-ink-soft'}`}>{helper.skills}</p>}
      <p className="mt-5">
        <Link
          href={`/aidants/${helper.id}`}
          className={`font-bold underline underline-offset-4 ${first ? 'text-white' : 'text-brand-700 hover:text-brand-900'}`}
        >
          Voir le profil et les avis<span className="sr-only"> de {displayName(helper)}</span>{' '}
          <span aria-hidden="true">→</span>
        </Link>
      </p>
    </li>
  );
}
