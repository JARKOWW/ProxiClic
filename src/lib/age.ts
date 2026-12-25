// Âge et date de naissance : limites d'âge, calcul, contrôle de la saisie.
import { TIME_ZONE } from './format';

// ─── Limites ───

export const MIN_AGE = 15;
export const MAX_AGE = 120;
/** Un aidant va seul chez les gens : il doit être majeur. */
export const HELPER_MIN_AGE = 18;
/** À partir de cet âge, le demandeur a l'affichage simplifié. */
const SIMPLE_VIEW_MIN_AGE = 45;

export const HELPER_AGE_ERROR = `Pour aider vos voisins à domicile, vous devez avoir au moins ${HELPER_MIN_AGE} ans.`;

// ─── Calcul ───

/** Date du jour à Paris, au format AAAA-MM-JJ. */
const todayInParis = () => new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date());

/** Âge aujourd'hui, à partir d'une date AAAA-MM-JJ. */
export function ageFrom(birthDate: string): number {
  const [birthYear, birthMonth, birthDay] = birthDate.split('-').map(Number);
  const [year, month, day] = todayInParis().split('-').map(Number);
  const birthdayPassed = month > birthMonth || (month === birthMonth && day >= birthDay);
  return year - birthYear - (birthdayPassed ? 0 : 1);
}

/** Affichage simplifié ? Oui pour un demandeur de 45 ans ou plus. */
export const simpleViewForAge = (role: string, birthDate: string) =>
  role === 'client' && ageFrom(birthDate) >= SIMPLE_VIEW_MIN_AGE;

// ─── Saisie en trois cases : jour, mois, année ───

export type BirthDateInput = { birthDay?: string; birthMonth?: string; birthYear?: string };

/** Les trois cases sont vides ? */
export const birthDateEmpty = (input: BirthDateInput) => !input.birthDay && !input.birthMonth && !input.birthYear;

/** Trois cases → date AAAA-MM-JJ, ou l'erreur à afficher. */
export function parseBirthDate({
  birthDay,
  birthMonth,
  birthYear,
}: BirthDateInput): { date: string } | { error: string } {
  if (!birthDay || !birthMonth || !birthYear) {
    return { error: 'Veuillez indiquer votre date de naissance complète : jour, mois et année.' };
  }
  if (!/^\d{1,2}$/.test(birthDay) || !/^\d{1,2}$/.test(birthMonth) || !/^\d{4}$/.test(birthYear)) {
    return { error: 'La date de naissance doit être écrite en chiffres, par exemple 14 / 03 / 1952.' };
  }

  // 31 février : JavaScript le transforme en 3 mars. On compare donc avec la saisie.
  const [day, month, year] = [Number(birthDay), Number(birthMonth), Number(birthYear)];
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return { error: 'Cette date n’existe pas. Vérifiez le jour et le mois.' };
  }

  const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const age = ageFrom(date);
  if (age < MIN_AGE || age > MAX_AGE) {
    return { error: `Vous devez avoir entre ${MIN_AGE} et ${MAX_AGE} ans pour vous inscrire.` };
  }
  return { date };
}
