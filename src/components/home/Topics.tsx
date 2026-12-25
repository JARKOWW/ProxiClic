import { CATEGORIES, CATEGORY_KEYS } from '@/lib/constants';

/** Rouge, blanc, rose, rouge, blanc, rose… */
const STYLES = ['bg-brand-700 text-white', 'bg-white', 'bg-brand-100 text-brand-900'];

/** « Pour quoi peut-on demander de l'aide ? » : toutes les catégories. */
export function Topics() {
  return (
    <section className="container-page py-20 text-center" aria-labelledby="sujets">
      <p className="eyebrow">Les sujets</p>
      <h2 id="sujets" className="section-title">
        Pour quoi peut-on <span className="marker">demander de l’aide</span> ?
      </h2>
      <p className="page-lead mx-auto">Tous les petits tracas numériques du quotidien, sans jargon.</p>
      <ul className="mt-10 flex flex-wrap justify-center gap-3">
        {CATEGORY_KEYS.map((key, index) => (
          <li
            key={key}
            className={`lift shadow-soft flex min-h-14 items-center gap-3 rounded-full py-2 pr-6 pl-2 text-lg font-bold ${STYLES[index % STYLES.length]}`}
          >
            <span
              aria-hidden="true"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-2xl"
            >
              {CATEGORIES[key].icon}
            </span>
            {CATEGORIES[key].label}
          </li>
        ))}
      </ul>
    </section>
  );
}
