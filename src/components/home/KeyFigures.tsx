import { formatRating, pluralize } from '@/lib/format';
import type { communityStats } from '@/lib/stats';

const STYLES = [
  'bg-brand-700 text-white',
  'bg-brand-100 text-brand-900',
  'bg-ink text-white',
  'border-line border bg-white text-ink',
];

/** Quatre chiffres clés, calculés en direct depuis la base. */
export function KeyFigures({ stats }: { stats: Awaited<ReturnType<typeof communityStats>> }) {
  const figures = [
    { value: String(stats.members), label: pluralize(stats.members, 'voisin inscrit', 'voisins inscrits') },
    {
      value: String(stats.completed),
      label: pluralize(stats.completed, 'coup de main réalisé', 'coups de main réalisés'),
    },
    {
      value: stats.average === null ? '—' : `${formatRating(stats.average)} / 5`,
      label: stats.reviewCount > 0 ? `note moyenne sur ${stats.reviewCount} avis` : 'note moyenne',
    },
    {
      value: String(stats.neighborhoods),
      label: pluralize(stats.neighborhoods, 'quartier couvert', 'quartiers couverts'),
    },
  ];

  return (
    <section aria-labelledby="chiffres" className="container-page">
      <h2 id="chiffres" className="sr-only">
        Proxi’Clic en chiffres
      </h2>
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {figures.map((figure, index) => (
          <div key={figure.label} className={`lift flex flex-col-reverse rounded-3xl p-5 sm:p-6 ${STYLES[index]}`}>
            <dt className="mt-1 opacity-90">{figure.label}</dt>
            <dd className="font-display text-4xl font-extrabold sm:text-5xl">{figure.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
