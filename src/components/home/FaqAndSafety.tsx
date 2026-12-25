// ─── Textes ───

const FAQ = [
  {
    question: 'Faut-il être à l’aise avec l’informatique pour s’inscrire ?',
    answer:
      'Non. Le site est écrit en gros caractères, avec de grands boutons et des explications simples. Si vous savez lire un e-mail, vous saurez publier une demande. Un proche peut aussi vous aider à créer votre compte.',
  },
  {
    question: 'Qui sont les aidants ?',
    answer:
      'Des adultes qui habitent votre ville : étudiants, jeunes actifs… Chacun a un profil avec son quartier, ses compétences, son grade et les avis laissés par les voisins qu’il a déjà aidés.',
  },
  {
    question: 'Mes informations personnelles sont-elles protégées ?',
    answer:
      'Oui. Les autres membres ne voient que votre prénom, l’initiale de votre nom et votre quartier. Votre adresse et votre numéro de téléphone ne sont communiqués qu’à la personne avec qui un rendez-vous est confirmé.',
  },
  {
    question: 'Comment choisir entre plusieurs propositions ?',
    answer:
      'Pour chaque proposition, vous voyez le créneau proposé, la présentation de l’aidant, son grade et sa note moyenne. Vous pouvez lui écrire avant d’accepter. Les autres propositions sont alors refusées automatiquement.',
  },
  {
    question: 'Que se passe-t-il après la visite ?',
    answer:
      'Vous indiquez que l’intervention a eu lieu, puis vous pouvez laisser une note de 1 à 5 étoiles et un petit mot. Vos avis aident les autres voisins à choisir et font progresser l’aidant dans les grades.',
  },
];

const SAFETY_TIPS = [
  'Ne communiquez jamais vos mots de passe ni vos codes bancaires, même à un aidant.',
  'Restez à côté de l’aidant pendant l’intervention : c’est aussi le meilleur moyen d’apprendre.',
  'Échangez d’abord par la messagerie du site pour faire connaissance.',
  'En cas de doute, demandez à un proche d’être présent lors de la première visite.',
];

// ─── Affichage ───

/** Questions fréquentes à gauche, conseils de prudence à droite. */
export function FaqAndSafety() {
  return (
    <section className="container-page grid gap-10 py-20 lg:grid-cols-[3fr_2fr]">
      <div>
        <p className="eyebrow">FAQ</p>
        <h2 className="section-title">Questions fréquentes</h2>
        <div className="mt-8 space-y-3">
          {FAQ.map((item) => (
            <details
              key={item.question}
              className="group border-line shadow-soft open:border-brand-700 rounded-3xl border bg-white"
            >
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-6 py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="bg-brand-100 text-brand-700 group-open:bg-brand-700 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none transition-transform group-open:rotate-45 group-open:text-white"
                >
                  +
                </span>
              </summary>
              <p className="text-ink-soft px-6 pb-6">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>

      <aside
        aria-labelledby="conseils"
        className="bg-brand-700 shadow-pop self-start rounded-3xl p-7 text-white lg:mt-24 lg:rotate-1"
      >
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-3xl">
          🔒
        </span>
        <h2 id="conseils" className="mt-4 text-3xl">
          Nos conseils de prudence
        </h2>
        <ul className="mt-5 space-y-4">
          {SAFETY_TIPS.map((tip) => (
            <li key={tip} className="flex gap-3">
              <span
                aria-hidden="true"
                className="text-brand-700 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white font-bold"
              >
                ✓
              </span>
              {tip}
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
