'use server';
// Demandes d'aide : publier, annuler.

import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { requests } from '@/db/schema';
import { requireUser, UNVERIFIED_EMAIL_ERROR, type SessionUser } from '@/lib/auth';
import { CATEGORIES } from '@/lib/constants';
import { fieldErrors, FIX_FIELDS, formValues, type FormState } from '@/lib/form';
import { excerpt } from '@/lib/format';
import { afterAction } from '@/lib/navigation';
import { emailCancelled } from '@/lib/notifications';
import { rateLimit } from '@/lib/rate-limit';
import { refreshPages } from '@/lib/refresh';
import { cancelActiveRequests } from '@/lib/requests';
import { idSchema, requestSchema, simpleRequestSchema } from '@/lib/validation';

// ─── Publier ───

/** Droit de publier ? Renvoie l'erreur, ou null si tout va bien. */
async function publishError(user: SessionUser): Promise<string | null> {
  if (user.role !== 'client') return 'Seuls les demandeurs peuvent publier une demande.';
  if (!user.emailVerifiedAt) return UNVERIFIED_EMAIL_ERROR;
  const limit = await rateLimit('request', user.id);
  return limit.allowed ? null : 'Vous avez publié beaucoup de demandes aujourd’hui. Réessayez demain.';
}

/** L'auteur et son lieu, recopiés de son profil. */
const authorOf = ({ id, neighborhood, city, cityCode }: SessionUser) => ({
  clientId: id,
  neighborhood,
  city,
  cityCode,
});

/** Formulaire complet (/demandes/nouvelle). */
export async function createRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const refused = await publishError(user);
  if (refused) return { error: refused, values };

  const parsed = requestSchema.safeParse(values);
  if (!parsed.success) return { error: FIX_FIELDS, fieldErrors: fieldErrors(parsed.error), values };

  const [created] = await db
    .insert(requests)
    .values({ ...parsed.data, ...authorOf(user) })
    .returning({ id: requests.id });

  refreshPages();
  redirect(afterAction(user, `/demandes/${created.id}`, 'publiee'));
}

/** Formulaire simplifié (/mon-espace) : pas de titre à écrire, il est fabriqué ici. */
export async function createSimpleRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const refused = await publishError(user);
  if (refused) return { error: refused, values };

  const parsed = simpleRequestSchema.safeParse(values);
  if (!parsed.success) {
    return { error: 'Il manque une information.', fieldErrors: fieldErrors(parsed.error), values };
  }

  // Titre = « Imprimante : Mon imprimante n'imprime plus… »
  const firstLine = parsed.data.description.split('\n')[0];
  const title = `${CATEGORIES[parsed.data.category].label} : ${excerpt(firstLine, 70)}`;
  await db.insert(requests).values({ ...parsed.data, ...authorOf(user), title });

  refreshPages();
  redirect(afterAction(user, '/mes-demandes', 'publiee'));
}

// ─── Annuler ───

/** Le demandeur annule sa demande. Ses rendez-vous en cours sont annulés aussi. */
export async function cancelRequest(requestId: number): Promise<void> {
  const user = await requireUser();
  const id = idSchema.safeParse(requestId);
  if (!id.success) return;

  // Seulement SA demande.
  const mine = and(eq(requests.id, id.data), eq(requests.clientId, user.id));
  emailCancelled(await db.transaction((tx) => cancelActiveRequests(tx, mine)), 'client');

  refreshPages();
  redirect(afterAction(user, '/mes-demandes', 'annulee'));
}
