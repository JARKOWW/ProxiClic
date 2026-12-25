import { z } from 'zod';
import { ADDRESS_MAX_LENGTH } from './address';
import { ageFrom, HELPER_MIN_AGE, MAX_AGE, MIN_AGE, simpleViewForAge } from './age';
import { CATEGORY_KEYS, DURATIONS, REVIEW_TAG_KEYS, ROLES } from './constants';

/** État renvoyé par les actions serveur aux formulaires. */
export type FormState =
  | {
      error?: string;
      success?: string;
      fieldErrors?: Record<string, string[] | undefined>;
      values?: Record<string, string>;
    }
  | undefined;

/** Extrait les champs texte d'un FormData (les fichiers sont ignorés). */
export function formValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string' && !key.startsWith('$ACTION')) out[key] = value;
  }
  return out;
}

export const fieldErrors = (error: z.ZodError) =>
  z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;

/**
 * Erreurs d'un formulaire avec date de naissance : la date est vérifiée même quand un autre champ
 * est faux, pour que toutes les corrections soient demandées en une seule fois.
 */
export function fieldErrorsWithBirthDate(error: z.ZodError, values: Record<string, string>, optional = false) {
  const errors = fieldErrors(error);
  const empty = !values.birthDay && !values.birthMonth && !values.birthYear;
  if (!errors.birthDate && !(optional && empty)) {
    const birth = parseBirthDate(values);
    if ('error' in birth) errors.birthDate = [birth.error];
    else if (values.role === 'helper' && ageFrom(birth.date) < HELPER_MIN_AGE) errors.birthDate = [helperAgeError];
  }
  return errors;
}

const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} est obligatoire.` })
    .trim()
    .min(min, min <= 1 ? `${label} est obligatoire.` : `${label} doit contenir au moins ${min} caractères.`)
    .max(max, `${label} ne doit pas dépasser ${max} caractères.`);

const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} ne doit pas dépasser ${max} caractères.`)
    .optional()
    .transform((v) => (v ? v : null));

const email = z
  .string({ error: "L'adresse e-mail est obligatoire." })
  .trim()
  .toLowerCase()
  .max(254, "L'adresse e-mail est trop longue.")
  .pipe(z.email('Veuillez saisir une adresse e-mail valide, par exemple nom@exemple.fr.'));

/**
 * Règle conforme à la recommandation CNIL (délibération 2022-100) : 12 caractères minimum,
 * avec une limitation des tentatives de connexion (voir lib/rate-limit.ts).
 */
export const PASSWORD_MIN_LENGTH = 12;

export const password = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(PASSWORD_MIN_LENGTH, `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`)
  .max(72, 'Le mot de passe ne doit pas dépasser 72 caractères.')
  .regex(/[A-Za-zÀ-ÿ]/, 'Le mot de passe doit contenir au moins une lettre.')
  .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre.');

/** La ville est vérifiée à part, avec le code postal, dans la liste officielle des communes (lib/communes.ts). */
const location = {
  neighborhood: requiredText('Le quartier', 2, 80),
  postalCode: z
    .string({ error: 'Le code postal est obligatoire.' })
    .trim()
    .regex(/^\d{5}$/, 'Le code postal doit comporter 5 chiffres, par exemple 69004.'),
};

const identity = {
  firstName: requiredText('Le prénom', 2, 60),
  lastName: requiredText('Le nom', 2, 60),
};

/**
 * Date de naissance saisie en trois champs (jour, mois, année) : plus simple qu'un calendrier
 * pour beaucoup de personnes, et utilisable au clavier comme avec un lecteur d'écran.
 */
const birthDateFields = {
  birthDay: z.string().trim().optional(),
  birthMonth: z.string().trim().optional(),
  birthYear: z.string().trim().optional(),
};

type BirthDateInput = { birthDay?: string; birthMonth?: string; birthYear?: string };

/** Renvoie la date au format AAAA-MM-JJ, ou un message d'erreur en clair. */
export function parseBirthDate({ birthDay, birthMonth, birthYear }: BirthDateInput): { date: string } | { error: string } {
  if (!birthDay || !birthMonth || !birthYear) {
    return { error: 'Veuillez indiquer votre date de naissance complète : jour, mois et année.' };
  }
  if (!/^\d{1,2}$/.test(birthDay) || !/^\d{1,2}$/.test(birthMonth) || !/^\d{4}$/.test(birthYear)) {
    return { error: 'La date de naissance doit être écrite en chiffres, par exemple 14 / 03 / 1952.' };
  }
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

/** Ajoute le champ `birthDate` validé (ou une erreur sur `birthDate`) à partir des trois champs saisis. */
function withBirthDate<T extends BirthDateInput>(data: T, ctx: z.RefinementCtx) {
  const { birthDay: _d, birthMonth: _m, birthYear: _y, ...rest } = data;
  const parsed = parseBirthDate(data);
  if ('error' in parsed) {
    ctx.addIssue({ code: 'custom', path: ['birthDate'], message: parsed.error });
    return z.NEVER;
  }
  return { ...rest, birthDate: parsed.date };
}

/** Les aidants se rendent au domicile des demandeurs : ils doivent être majeurs. */
export const helperAgeError = `Pour aider vos voisins à domicile, vous devez avoir au moins ${HELPER_MIN_AGE} ans.`;

export const registerSchema = z
  .object({
    role: z.enum(ROLES, { error: 'Veuillez choisir un type de compte.' }),
    ...identity,
    email,
    password,
    ...location,
    ...birthDateFields,
    acceptTerms: z.literal('on', {
      error: 'Veuillez accepter les conditions d’utilisation pour créer votre compte.',
    }),
  })
  .transform(withBirthDate)
  .transform((data, ctx) => {
    if (data.role === 'helper' && ageFrom(data.birthDate) < HELPER_MIN_AGE) {
      ctx.addIssue({ code: 'custom', path: ['birthDate'], message: helperAgeError });
      return z.NEVER;
    }
    const { acceptTerms: _accept, ...rest } = data;
    return { ...rest, simpleView: simpleViewForAge(data.role, data.birthDate) };
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: 'Indiquez votre mot de passe actuel.' }).min(1, 'Indiquez votre mot de passe actuel.').max(72),
    newPassword: password,
    confirmPassword: z.string().optional(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Les deux nouveaux mots de passe ne sont pas identiques.',
  });

/** Demande en affichage simplifié : pas de titre à inventer, il est déduit de la catégorie et du texte. */
export const simpleRequestSchema = z.object({
  category: z.enum(CATEGORY_KEYS, { error: 'Veuillez choisir ce qui vous pose problème.' }),
  description: requiredText('L’explication', 10, 1500),
  availability: optionalText('Les disponibilités', 200),
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Le mot de passe est obligatoire.' }).min(1, 'Le mot de passe est obligatoire.').max(72),
});

/** Adresse où l'aidant est attendu, demandée quand on accepte un rendez-vous. */
export const acceptBookingSchema = z.object({ address: requiredText('L’adresse', 5, ADDRESS_MAX_LENGTH) });

/** Hors d'une acceptation, on peut aussi effacer son adresse. */
export const addressSchema = z.object({ address: optionalText('L’adresse', ADDRESS_MAX_LENGTH) });

export const profileSchema = z.object({
  ...identity,
  ...location,
  ...addressSchema.shape,
  phone: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^(?:\+33 ?|0)[1-9](?:[ .-]?\d{2}){4}$/.test(v), {
      error: 'Veuillez saisir un numéro de téléphone valide, par exemple 06 12 34 56 78.',
    }),
  bio: optionalText('La présentation', 500),
  skills: optionalText('Les compétences', 200),
  ...birthDateFields,
}).transform((data, ctx) => {
  // Facultative dans le profil (comptes créés avant son ajout), mais complète et valide si elle est saisie.
  if (!data.birthDay && !data.birthMonth && !data.birthYear) {
    const { birthDay: _d, birthMonth: _m, birthYear: _y, ...rest } = data;
    return { ...rest, birthDate: null as string | null };
  }
  return withBirthDate(data, ctx);
});

export const requestSchema = z.object({
  title: requiredText('Le titre', 5, 100),
  category: z.enum(CATEGORY_KEYS, { error: 'Veuillez choisir une catégorie.' }),
  description: requiredText('La description', 20, 1500),
  availability: optionalText('Les disponibilités', 200),
});

export const bookingSchema = z.object({
  date: z.string({ error: 'Veuillez choisir un jour.' }).regex(/^\d{4}-\d{2}-\d{2}$/, 'Veuillez choisir un jour.'),
  time: z
    .string({ error: 'Veuillez choisir une heure.' })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Veuillez choisir une heure.'),
  durationMin: z.coerce
    .number()
    .refine((n) => (DURATIONS as readonly number[]).includes(n), { error: 'Veuillez choisir une durée.' }),
  message: optionalText('Le message', 1000),
});

export const messageSchema = z.object({
  body: requiredText('Le message', 1, 2000),
});

export const reviewSchema = z.object({
  rating: z.coerce
    .number({ error: 'Veuillez choisir une note.' })
    .int('Veuillez choisir une note.')
    .min(1, 'Veuillez choisir une note entre 1 et 5 étoiles.')
    .max(5, 'Veuillez choisir une note entre 1 et 5 étoiles.'),
  comment: optionalText('Le commentaire', 600),
  /** Compliments cochés, enregistrés sous forme de clés séparées par des virgules. */
  tags: z
    .array(z.enum(REVIEW_TAG_KEYS, { error: 'Ce compliment est inconnu.' }))
    .max(REVIEW_TAG_KEYS.length)
    .default([])
    .transform((tags) => (tags.length ? [...new Set(tags)].join(',') : null)),
});

export const replySchema = z.object({
  reply: requiredText('La réponse', 2, 600),
});

export const idSchema = z.coerce.number().int().positive();

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1).max(100),
    newPassword: password,
    confirmPassword: z.string().optional(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    error: 'Les deux mots de passe ne sont pas identiques.',
  });
