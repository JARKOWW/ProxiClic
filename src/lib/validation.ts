// Règles de tous les formulaires (Zod). Le serveur vérifie toujours, même si le navigateur a déjà vérifié.
import { z } from 'zod';
import {
  ageFrom,
  birthDateEmpty,
  HELPER_AGE_ERROR,
  HELPER_MIN_AGE,
  parseBirthDate,
  simpleViewForAge,
  type BirthDateInput,
} from './age';
import type { FoundCommune } from './communes';
import { CATEGORY_KEYS, DURATIONS, REPORT_REASON_KEYS, REPORT_TYPES, ROLES, TEXT_MAX } from './constants';
import { fieldErrors } from './form';
import { REVIEW_TAG_KEYS } from './review-tags';

// ─── Briques de base ───

/** Texte obligatoire, entre min et max caractères. */
const requiredText = (label: string, min: number, max: number) =>
  z
    .string({ error: `${label} est obligatoire.` })
    .trim()
    .min(min, min <= 1 ? `${label} est obligatoire.` : `${label} doit contenir au moins ${min} caractères.`)
    .max(max, `${label} ne doit pas dépasser ${max} caractères.`);

/** Texte facultatif. Vide → null en base. */
const optionalText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} ne doit pas dépasser ${max} caractères.`)
    .optional()
    .transform((value) => value || null);

const email = z
  .string({ error: "L'adresse e-mail est obligatoire." })
  .trim()
  .toLowerCase()
  .max(254, "L'adresse e-mail est trop longue.")
  .pipe(z.email('Veuillez saisir une adresse e-mail valide, par exemple nom@exemple.fr.'));

/** Identifiant reçu dans une adresse ou une action : entier positif. */
export const idSchema = z.coerce.number().int().positive();

// ─── Mots de passe ───

// 12 caractères : règle de la CNIL. 72 : au-delà, bcrypt ignore la suite.
const PASSWORD_MIN = 12;
const PASSWORD_MAX = 72;

const newPassword = z
  .string({ error: 'Le mot de passe est obligatoire.' })
  .min(PASSWORD_MIN, `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`)
  .max(PASSWORD_MAX, `Le mot de passe ne doit pas dépasser ${PASSWORD_MAX} caractères.`)
  .regex(/[A-Za-zÀ-ÿ]/, 'Le mot de passe doit contenir au moins une lettre.')
  .regex(/\d/, 'Le mot de passe doit contenir au moins un chiffre.');

/** Mot de passe déjà choisi : on vérifie juste qu'il est rempli. */
const existingPassword = (message: string) => z.string({ error: message }).min(1, message).max(PASSWORD_MAX);

const samePasswords = (data: { newPassword: string; confirmPassword?: string }) =>
  data.newPassword === data.confirmPassword;

export const loginSchema = z.object({
  email,
  password: existingPassword('Le mot de passe est obligatoire.'),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ token: z.string().min(1).max(100), newPassword, confirmPassword: z.string().optional() })
  .refine(samePasswords, { path: ['confirmPassword'], error: 'Les deux mots de passe ne sont pas identiques.' });

export const changePasswordSchema = z
  .object({
    currentPassword: existingPassword('Indiquez votre mot de passe actuel.'),
    newPassword,
    confirmPassword: z.string().optional(),
  })
  .refine(samePasswords, {
    path: ['confirmPassword'],
    error: 'Les deux nouveaux mots de passe ne sont pas identiques.',
  });

// ─── Compte : champs communs à l'inscription et au profil ───

/**
 * Lettres, espaces, tirets, apostrophes, et un point en fin de mot (« J.-P. »).
 * Le nom part dans les e-mails des autres : « www.arnaque.com » y deviendrait un lien.
 */
const personName = (label: string) =>
  requiredText(label, 2, 60).regex(
    /^(?:[\p{L}\p{M}'’ -]|\.(?=[ -]|$))+$/u,
    `${label} ne doit contenir que des lettres.`,
  );

const identity = { firstName: personName('Le prénom'), lastName: personName('Le nom') };

// La ville n'est pas ici : elle est vérifiée avec le code postal, dans lib/communes.ts.
const location = {
  neighborhood: requiredText('Le quartier', 2, 80),
  postalCode: z
    .string({ error: 'Le code postal est obligatoire.' })
    .trim()
    .regex(/^\d{5}$/, 'Le code postal doit comporter 5 chiffres, par exemple 69004.'),
};

const birthDateFields = {
  birthDay: z.string().trim().optional(),
  birthMonth: z.string().trim().optional(),
  birthYear: z.string().trim().optional(),
};

/** Remplace les trois cases par `birthDate`, ou signale l'erreur. */
function withBirthDate<T extends BirthDateInput>(data: T, ctx: z.RefinementCtx) {
  const { birthDay: _day, birthMonth: _month, birthYear: _year, ...rest } = data;
  const parsed = parseBirthDate(data);
  if ('error' in parsed) {
    ctx.addIssue({ code: 'custom', path: ['birthDate'], message: parsed.error });
    return z.NEVER;
  }
  return { ...rest, birthDate: parsed.date };
}

/**
 * Toutes les erreurs d'un compte en une seule fois : champs, ville, date de naissance.
 * Zod ne regarde pas la date quand un autre champ est faux, on la vérifie donc ici.
 */
export function accountErrors(
  parsed: { success: true } | { success: false; error: z.ZodError },
  place: FoundCommune,
  values: Record<string, string>,
  { birthDateOptional = false } = {},
) {
  if (parsed.success) return { ...place.errors };

  const errors = fieldErrors(parsed.error);
  if (!errors.birthDate && !(birthDateOptional && birthDateEmpty(values))) {
    const birth = parseBirthDate(values);
    if ('error' in birth) errors.birthDate = [birth.error];
    else if (values.role === 'helper' && ageFrom(birth.date) < HELPER_MIN_AGE) errors.birthDate = [HELPER_AGE_ERROR];
  }
  return { ...place.errors, ...errors };
}

// ─── Inscription ───

export const registerSchema = z
  .object({
    role: z.enum(ROLES, { error: 'Veuillez choisir un type de compte.' }),
    ...identity,
    email,
    password: newPassword,
    ...location,
    ...birthDateFields,
    acceptTerms: z.literal('on', {
      error: 'Veuillez accepter les conditions d’utilisation pour créer votre compte.',
    }),
  })
  .transform(withBirthDate)
  .transform(({ acceptTerms: _accept, ...data }, ctx) => {
    if (data.role === 'helper' && ageFrom(data.birthDate) < HELPER_MIN_AGE) {
      ctx.addIssue({ code: 'custom', path: ['birthDate'], message: HELPER_AGE_ERROR });
      return z.NEVER;
    }
    return { ...data, simpleView: simpleViewForAge(data.role, data.birthDate) };
  });

// ─── Adresse ───

/** En acceptant un rendez-vous : obligatoire, l'aidant doit savoir où venir. */
export const acceptBookingSchema = z.object({ address: requiredText('L’adresse', 5, TEXT_MAX.address) });

/** Dans le compte : facultative, on peut l'effacer. */
export const addressSchema = z.object({ address: optionalText('L’adresse', TEXT_MAX.address) });

// ─── Profil ───

export const profileSchema = z
  .object({
    ...identity,
    ...location,
    ...addressSchema.shape,
    phone: z
      .string()
      .trim()
      .optional()
      .transform((value) => value || null)
      .refine((value) => value === null || /^(?:\+33 ?|0)[1-9](?:[ .-]?\d{2}){4}$/.test(value), {
        error: 'Veuillez saisir un numéro de téléphone valide, par exemple 06 12 34 56 78.',
      }),
    bio: optionalText('La présentation', TEXT_MAX.bio),
    skills: optionalText('Les compétences', TEXT_MAX.skills),
    ...birthDateFields,
  })
  .transform((data, ctx) => {
    // Vieux comptes sans date de naissance : on peut laisser vide.
    if (birthDateEmpty(data)) {
      const { birthDay: _day, birthMonth: _month, birthYear: _year, ...rest } = data;
      return { ...rest, birthDate: null as string | null };
    }
    return withBirthDate(data, ctx);
  });

// ─── Demandes d'aide ───

export const requestSchema = z.object({
  title: requiredText('Le titre', 5, TEXT_MAX.title),
  category: z.enum(CATEGORY_KEYS, { error: 'Veuillez choisir une catégorie.' }),
  description: requiredText('La description', 20, TEXT_MAX.description),
  availability: optionalText('Les disponibilités', TEXT_MAX.availability),
});

/** Affichage simplifié : pas de titre, il est fabriqué tout seul (actions/requests.ts). */
export const simpleRequestSchema = z.object({
  category: z.enum(CATEGORY_KEYS, { error: 'Veuillez choisir ce qui vous pose problème.' }),
  description: requiredText('L’explication', 10, TEXT_MAX.description),
  availability: optionalText('Les disponibilités', TEXT_MAX.availability),
});

// ─── Rendez-vous ───

export const bookingSchema = z.object({
  date: z.string({ error: 'Veuillez choisir un jour.' }).regex(/^\d{4}-\d{2}-\d{2}$/, 'Veuillez choisir un jour.'),
  time: z
    .string({ error: 'Veuillez choisir une heure.' })
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Veuillez choisir une heure.'),
  durationMin: z.coerce
    .number()
    .refine((minutes) => (DURATIONS as readonly number[]).includes(minutes), { error: 'Veuillez choisir une durée.' }),
  message: optionalText('Le message', TEXT_MAX.bookingNote),
});

// ─── Messages ───

export const messageSchema = z.object({
  body: requiredText('Le message', 1, TEXT_MAX.message),
});

// ─── Avis ───

export const reviewSchema = z.object({
  rating: z.coerce
    .number({ error: 'Veuillez choisir une note.' })
    .int('Veuillez choisir une note.')
    .min(1, 'Veuillez choisir une note entre 1 et 5 étoiles.')
    .max(5, 'Veuillez choisir une note entre 1 et 5 étoiles.'),
  comment: optionalText('Le commentaire', TEXT_MAX.comment),
  // Liste cochée → « patient,ponctuel » en base (sans doublon).
  tags: z
    .array(z.enum(REVIEW_TAG_KEYS, { error: 'Ce compliment est inconnu.' }))
    .max(REVIEW_TAG_KEYS.length)
    .default([])
    .transform((tags) => (tags.length ? [...new Set(tags)].join(',') : null)),
});

export const replySchema = z.object({
  reply: requiredText('La réponse', 2, TEXT_MAX.reply),
});

// ─── Signalements ───

/** Ce qu'on signale, lu dans l'adresse : /signaler/avis/12. */
export const reportTargetSchema = z.object({ type: z.enum(REPORT_TYPES), id: idSchema });

export const reportSchema = z
  .object({
    reason: z.enum(REPORT_REASON_KEYS, { error: 'Veuillez choisir une raison.' }),
    details: optionalText('L’explication', TEXT_MAX.reportDetails),
  })
  .refine((data) => data.reason !== 'autre' || data.details, {
    path: ['details'],
    error: 'Expliquez en quelques mots ce qui ne va pas.',
  });
