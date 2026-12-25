import { GRADES } from '@/lib/grades';

/** Les cinq grades (liste dans lib/grades.ts). Le dernier est en rouge. */
export function GradesList() {
  return (
    <section className="px-3 sm:px-4" aria-labelledby="grades">
      <div className="bg-ink zoom-in mx-auto max-w-6xl rounded-[2.5rem] px-4 py-16 text-white sm:px-10">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow">Progression</p>
          <h2 id="grades" className="section-title">
            Les grades Proxi’Clic
          </h2>
          <p className="text-brand-100 mt-2 max-w-2xl text-lg">
            Chaque coup de main compte : plus un aidant rend service, plus il monte en grade.
          </p>
          <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {GRADES.map((grade, index) => {
              const last = index === GRADES.length - 1;
              return (
                <li
                  key={grade.name}
                  className={`lift flex flex-col rounded-3xl p-5 ${last ? 'bg-brand-700 text-white' : 'text-ink bg-white'}`}
                >
                  <span className="flex items-center justify-between">
                    <span aria-hidden="true" className="text-5xl">
                      {grade.icon}
                    </span>
                    <span aria-hidden="true" className="font-display text-brand-200 text-3xl font-extrabold">
                      {index + 1}
                    </span>
                  </span>
                  <h3 className="mt-4 text-xl">{grade.name}</h3>
                  <p className={`mt-1 text-sm ${last ? 'text-brand-100' : 'text-ink-soft'}`}>{grade.description}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
