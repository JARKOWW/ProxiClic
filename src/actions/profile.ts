'use server';

import { and, eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/db';
import { requests, users } from '@/db/schema';
import { redirect } from 'next/navigation';
import { ageFrom, HELPER_MIN_AGE, simpleViewForAge } from '@/lib/age';
import { homeFor, requireUser } from '@/lib/auth';
import { findCommune } from '@/lib/communes';
import {
  addressSchema,
  fieldErrors,
  fieldErrorsWithBirthDate,
  formValues,
  helperAgeError,
  profileSchema,
  type FormState,
} from '@/lib/validation';

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  const parsed = profileSchema.safeParse(values);
  const place = await findCommune(values);
  if (!parsed.success || 'errors' in place) {
    return {
      error: 'Certains champs sont à corriger.',
      fieldErrors: {
        ...('errors' in place ? place.errors : {}),
        ...(parsed.success ? {} : fieldErrorsWithBirthDate(parsed.error, values, !user.birthDate)),
      },
      values,
    };
  }

  const { skills, birthDate, address, ...data } = parsed.data;
  const location = { neighborhood: data.neighborhood, city: place.commune.name, cityCode: place.commune.code };
  // Une date de naissance déjà enregistrée ne peut pas être effacée, seulement corrigée.
  const nextBirthDate = birthDate ?? user.birthDate;
  if (user.role === 'helper' && nextBirthDate && ageFrom(nextBirthDate) < HELPER_MIN_AGE) {
    return { error: 'Certains champs sont à corriger.', fieldErrors: { birthDate: [helperAgeError] }, values };
  }
  // Nouvelle date de naissance : l'affichage est de nouveau attribué selon l'âge.
  const birthDateChanged = nextBirthDate !== null && nextBirthDate !== user.birthDate;
  const simpleView = birthDateChanged ? simpleViewForAge(user.role, nextBirthDate) : user.simpleView;

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({
        ...data,
        ...location,
        birthDate: nextBirthDate,
        simpleView,
        skills: user.role === 'helper' ? skills : null,
        address: user.role === 'client' ? address : null,
      })
      .where(eq(users.id, user.id));
    // Les demandes en cours suivent : l'aidant vient à l'adresse actuelle.
    await tx
      .update(requests)
      .set(location)
      .where(and(eq(requests.clientId, user.id), inArray(requests.status, ['open', 'booked'])));
  });

  revalidatePath('/', 'layout');
  if (simpleView !== user.simpleView) {
    redirect(`${homeFor({ role: user.role, simpleView })}?ok=${simpleView ? 'vue-simple' : 'vue-complete'}`);
  }
  return { success: 'Votre profil a bien été enregistré.' };
}

/** Le demandeur enregistre, corrige ou efface (champ vide) l'adresse où les aidants sont attendus. */
export async function updateAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);
  if (user.role !== 'client') return { error: 'Seuls les demandeurs indiquent une adresse.', values };

  const parsed = addressSchema.safeParse(values);
  if (!parsed.success) return { error: 'L’adresse est à corriger.', fieldErrors: fieldErrors(parsed.error), values };

  const { address } = parsed.data;
  await db.update(users).set({ address }).where(eq(users.id, user.id));
  revalidatePath('/', 'layout');
  return { success: address ? 'Votre adresse est enregistrée.' : 'Votre adresse est effacée.' };
}

/** Le demandeur passe de l'affichage complet à l'affichage simplifié, ou l'inverse. */
export async function setSimpleView(enabled: boolean): Promise<void> {
  const user = await requireUser();
  if (user.role !== 'client') return;

  const simpleView = enabled === true;
  await db.update(users).set({ simpleView }).where(eq(users.id, user.id));
  revalidatePath('/', 'layout');
  redirect(`${homeFor({ role: user.role, simpleView })}?ok=${simpleView ? 'vue-simple' : 'vue-complete'}`);
}
