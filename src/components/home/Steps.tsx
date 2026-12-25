const STEPS = [
  {
    title: 'Décrivez votre besoin',
    text: 'Imprimante à installer, Wi-Fi capricieux, téléphone à apprivoiser… Publiez votre demande en deux minutes.',
  },
  {
    title: 'Un voisin vous répond',
    text: 'Un aidant de votre quartier vous propose un créneau. Vous échangez par messages pour préciser les détails.',
  },
  {
    title: 'Il vient chez vous',
    text: 'Au jour convenu, votre voisin passe à domicile et prend le temps de tout vous expliquer.',
  },
];

/** « Comment ça marche ? » en 3 étapes. */
export function Steps() {
  return (
    <section className="px-3 sm:px-4" aria-labelledby="etapes">
      <div className="bg-brand-100 zoom-in mx-auto max-w-6xl rounded-[2.5rem] px-4 py-16 sm:px-10">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow bg-white">En 3 étapes</p>
          <h2 id="etapes" className="section-title">
            Comment ça marche ?
          </h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className={`lift card border-0 ${index === 1 ? 'md:translate-y-6' : ''}`}>
                <span aria-hidden="true" className="font-display text-brand-200 text-7xl leading-none font-extrabold">
                  0{index + 1}
                </span>
                <h3 className="mt-3 text-2xl">{step.title}</h3>
                <p className="text-ink-soft mt-2">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
