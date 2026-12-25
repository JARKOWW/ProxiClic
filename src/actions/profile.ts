'use server';
// Infos du membre : profil, adresse, type d'affichage.

import { and, eq, inArray } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { requests, users } from '@/db/schema';
import { ageFrom, HELPER_AGE_ERROR, HELPER_MIN_AGE, simpleViewForAge } from '@/lib/age';
import { requireUser } from '@/lib/auth';
import { findCommune } from '@/lib/communes';
import { ACTIVE_REQUEST_STATUSES } from '@/lib/constants';
import { fieldErrors, FIX_FIELDS, formValues, type FormState } from '@/lib/form';
import { homeFor } from '@/lib/navigation';
import { refreshPages } from '@/lib/refresh';
import { accountErrors, addressSchema, profileSchema } from '@/lib/validation';

// ─── Profil ───

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);

  // 1. Vérifie les champs et la ville.
  const parsed = profileSchema.safeParse(values);
  const place = await findCommune(values);
  if (!parsed.success || !place.commune) {
    const errors = accountErrors(parsed, place, values, { birthDateOptional: !user.birthDate });
    return { error: FIX_FIELDS, fieldErrors: errors, values };
  }
  const { skills, address, birthDate: typedBirthDate, ...data } = parsed.data;

  // 2. Date de naissance : on peut la corriger, pas l'effacer.
  const birthDate = typedBirthDate ?? user.birthDate;
  if (user.role === 'helper' && birthDate && ageFrom(birthDate) < HELPER_MIN_AGE) {
    return { error: FIX_FIELDS, fieldErrors: { birthDate: [HELPER_AGE_ERROR] }, values };
  }
  // Date changée → on rechoisit l'affichage selon l'âge.
  const birthDateChanged = birthDate !== null && birthDate !== user.birthDate;
  const simpleView = birthDateChanged ? simpleViewForAge(user.role, birthDate) : user.simpleView;

  // 3. Enregistre. Les demandes en cours suivent le déménagement.
  const location = { neighborhood: data.neighborhood, city: place.commune.name, cityCode: place.commune.code };
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        ...data,
        ...location,
        birthDate,
        simpleView,
        skills: user.role === 'helper' ? skills : null,
        address: user.role === 'client' ? address : null,
      })
      .where(eq(users.id, user.id));
    await tx
      .update(requests)
      .set(location)
      .where(and(eq(requests.clientId, user.id), inArray(requests.status, ACTIVE_REQUEST_STATUSES)));
  });

  refreshPages();
  if (simpleView !== user.simpleView) redirect(viewChanged(simpleView));
  return { success: 'Votre profil a bien été enregistré.' };
}

// ─── Adresse ───

/** Enregistre, corrige ou efface (champ vide) l'adresse où l'aidant doit venir. */
export async function updateAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  if (user.role !== 'client') return { error: 'Seuls les demandeurs indiquent une adresse.', values };

  const parsed = addressSchema.safeParse(values);
  if (!parsed.success) return { error: 'L’adresse est à corriger.', fieldErrors: fieldErrors(parsed.error), values };

  const { address } = parsed.data;
  await db.update(users).set({ address }).where(eq(users.id, user.id));
  refreshPages();
  return { success: address ? 'Votre adresse est enregistrée.' : 'Votre adresse est effacée.' };
}

// ─── Affichage simplifié ou complet ───

export async function setSimpleView(enabled: boolean): Promise<void> {
  const user = await requireUser();
  if (user.role !== 'client') return;

  const simpleView = enabled === true;
  await db.update(users).set({ simpleView }).where(eq(users.id, user.id));
  refreshPages();
  redirect(viewChanged(simpleView));
}

/** L'affichage d'un demandeur vient de changer → sa nouvelle page d'accueil, avec un message. */
const viewChanged = (simpleView: boolean) =>
  `${homeFor({ role: 'client', simpleView })}?ok=${simpleView ? 'vue-simple' : 'vue-complete'}`;
