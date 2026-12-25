import { displayName, formatDate, pluralize } from '@/lib/format';
import { gradeFor } from '@/lib/grades';
import type { HelperProfile } from '@/lib/stats';

/** Grand cadre rouge du profil public : nom, lieu, grade, présentation. */
export function HelperIntro({ helper, stats }: Pick<HelperProfile, 'helper' | 'stats'>) {
  const grade = gradeFor(stats.completed);

  return (
    <section className="bg-brand-700 shadow-pop rounded-3xl p-6 text-white sm:p-8" aria-labelledby="aidant">
      <div className="flex flex-wrap items-center gap-5">
        <span
          aria-hidden="true"
          className="font-display text-brand-700 bg-brand-100 flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-white text-4xl font-extrabold"
        >
          {helper.firstName.charAt(0)}
        </span>
        <div>
          <h1 id="aidant" className="text-4xl sm:text-5xl">
            {displayName(helper)}
          </h1>
          <p className="text-brand-100 mt-1 text-lg">
            {helper.neighborhood}, {helper.city} · membre depuis le {formatDate(helper.createdAt)}
          </p>
        </div>
      </div>
      <p className="mt-5 flex flex-wrap items-center gap-3">
        <span className="badge text-brand-900 bg-white">
          <span aria-hidden="true">{grade.icon}</span>
          {grade.name}
        </span>
        <span>
          <strong>{stats.completed}</strong>{' '}
          {pluralize(stats.completed, 'intervention effectuée', 'interventions effectuées')}
        </span>
      </p>
      {helper.bio && <p className="mt-5 text-lg">{helper.bio}</p>}
      {helper.skills && (
        <p className="text-brand-100 mt-3">
          <strong className="text-white">Compétences :</strong> {helper.skills}
        </p>
      )}
    </section>
  );
}
