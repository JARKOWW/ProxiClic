import { ReviewTags } from '@/components/reviews/ReviewTags';
import { Stars } from '@/components/reviews/Stars';
import { formatRating, pluralize } from '@/lib/format';
import { REVIEW_TAG_KEYS } from '@/lib/review-tags';
import type { HelperProfile } from '@/lib/stats';

/** « Notes des voisins » : moyenne, barres par nombre d'étoiles, compliments. Caché sans avis. */
export function HelperRatings({
  stats,
  distribution,
  tagCounts,
}: Pick<HelperProfile, 'stats' | 'distribution' | 'tagCounts'>) {
  if (stats.average === null) return null;

  // Compliments, du plus reçu au moins reçu.
  const countOf = (tag: string) => tagCounts.get(tag) ?? 0;
  const topTags = REVIEW_TAG_KEYS.filter((tag) => countOf(tag) > 0).sort((a, b) => countOf(b) - countOf(a));

  return (
    <section className="card mt-6" aria-labelledby="notes">
      <h2 id="notes" className="text-2xl">
        Notes des voisins
      </h2>
      <div className="mt-5 grid items-center gap-6 sm:grid-cols-[auto_1fr]">
        {/* Moyenne */}
        <p className="text-center">
          <span className="font-display block text-6xl leading-none font-extrabold">{formatRating(stats.average)}</span>
          <Stars value={stats.average} size="text-2xl" />
          <span className="text-ink-soft block">{stats.reviewCount} avis</span>
        </p>

        {/* Barres : 5 étoiles, 4 étoiles… */}
        <ul className="space-y-1.5" aria-label="Répartition des notes">
          {distribution.map(({ stars, count }) => (
            <li key={stars} className="flex items-center gap-3">
              <span className="w-10 shrink-0 font-bold">
                {stars} <span aria-hidden="true">★</span>
                <span className="sr-only">{pluralize(stars, 'étoile', 'étoiles')} :</span>
              </span>
              <span className="bg-mute-bg h-3 flex-1 overflow-hidden rounded-full" aria-hidden="true">
                <span
                  className="bg-brand-700 block h-full rounded-full"
                  style={{ width: `${(count / stats.reviewCount) * 100}%` }}
                />
              </span>
              <span className="text-ink-soft w-16 shrink-0 text-right text-sm">
                {count} <span className="sr-only">avis</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {topTags.length > 0 && (
        <div className="border-line mt-6 border-t pt-5">
          <h3 className="mb-3 text-lg">Ce que les voisins ont apprécié</h3>
          <ReviewTags tags={topTags.join(',')} counts={tagCounts} />
        </div>
      )}
    </section>
  );
}
