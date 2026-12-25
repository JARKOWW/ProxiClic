import Link from 'next/link';
import { Stars } from '@/components/reviews/Stars';
import { formatRating, pluralize } from '@/lib/format';
import { gradeFor, nextGrade } from '@/lib/grades';
import type { HelperStats } from '@/lib/stats';

/** « Votre grade » sur le profil d'un aidant : grade, note, et ce qu'il manque pour le suivant. */
export function MyGrade({ userId, stats }: { userId: number; stats: HelperStats }) {
  const grade = gradeFor(stats.completed);
  const next = nextGrade(stats.completed);

  return (
    <section className="card mt-6" aria-labelledby="grade">
      <h2 id="grade" className="text-xl">
        Votre grade
      </h2>
      <p className="mt-3 flex items-center gap-3 text-2xl font-bold">
        <span aria-hidden="true" className="text-4xl">
          {grade.icon}
        </span>
        {grade.name}
      </p>
      <p className="mt-3">
        <strong>{stats.completed}</strong>{' '}
        {pluralize(stats.completed, 'intervention effectuée', 'interventions effectuées')}
        {stats.average !== null && (
          <>
            {' · '}
            <Stars value={stats.average} /> <strong>{formatRating(stats.average)}</strong> ({stats.reviewCount} avis)
          </>
        )}
      </p>
      <p className="text-ink-soft mt-2">
        {next
          ? `Encore ${next.remaining} ${pluralize(next.remaining, 'intervention', 'interventions')} pour devenir « ${next.grade.name} » ${next.grade.icon}`
          : 'Vous avez atteint le plus haut grade. Bravo et merci !'}
      </p>
      <p className="mt-4">
        <Link href={`/aidants/${userId}`} className="btn btn-secondary">
          Voir mon profil public et mes avis
        </Link>
      </p>
    </section>
  );
}
