import { CATEGORIES, CATEGORY_KEYS, type Category } from '@/lib/constants';

type Props = { category?: Category; everywhere: boolean; city: string };

/** Filtres de la liste des demandes. Formulaire GET : les choix vont dans l'adresse (?categorie=…&ville=…). */
export function RequestFilters({ category, everywhere, city }: Props) {
  return (
    <form method="get" className="card mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor="categorie" className="label">
          Catégorie
        </label>
        <select id="categorie" name="categorie" className="input" defaultValue={category ?? ''}>
          <option value="">Toutes les catégories</option>
          {CATEGORY_KEYS.map((key) => (
            <option key={key} value={key}>
              {CATEGORIES[key].label}
            </option>
          ))}
        </select>
      </div>
      <div className="flex-1">
        <label htmlFor="ville" className="label">
          Secteur
        </label>
        <select id="ville" name="ville" className="input" defaultValue={everywhere ? 'toutes' : ''}>
          <option value="">Ma ville ({city})</option>
          <option value="toutes">Toutes les villes</option>
        </select>
      </div>
      <button type="submit" className="btn btn-secondary">
        Filtrer
      </button>
    </form>
  );
}
