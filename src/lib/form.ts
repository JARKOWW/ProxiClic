// Outils communs aux formulaires : ce que l'action renvoie, lecture des champs, messages d'erreur.
import { z } from 'zod';

/** Réponse d'une action au formulaire. `values` sert à garder ce que la personne a tapé. */
export type FormState =
  | {
      error?: string;
      success?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      values?: Record<string, string>;
    }
  | undefined;

// ─── Messages repris partout ───

export const FIX_FIELDS = 'Certains champs sont à corriger.';
export const tooManyTries = (minutes: number) => `Trop de tentatives. Veuillez réessayer dans ${minutes} minutes.`;

// ─── Lecture ───

/** Champs texte du formulaire. Les fichiers et les champs internes de Next.js ($ACTION…) sont ignorés. */
export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string' && !key.startsWith('$ACTION')) values[key] = value;
  }
  return values;
}

/** Erreurs Zod rangées par champ. */
export const fieldErrors = (error: z.ZodError) =>
  z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
