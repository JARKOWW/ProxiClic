// Comparaison de textes et de lieux, sans se soucier des accents ni des majuscules.

/** « L'Été à Lyon ! » → « l ete a lyon » */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Nom de lieu comparable : « La Croix Rousse » = « Croix-Rousse », « St-Étienne » = « Saint-Étienne ». */
export const placeKey = (name: string) =>
  normalize(name)
    .replace(/\bst\b/g, 'saint')
    .replace(/\bste\b/g, 'sainte')
    .replace(/^(?:les?|la|l) (?=.)/, '');

export const samePlace = (a: string, b: string) => placeKey(a) === placeKey(b);

type InCity = { city: string; cityCode: string | null };

/** Même ville ? On compare le code officiel. S'il manque : on compare le nom. */
export const sameCity = (a: InCity, b: InCity) =>
  a.cityCode && b.cityCode ? a.cityCode === b.cityCode : samePlace(a.city, b.city);
