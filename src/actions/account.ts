'use server';
// Sécurité du compte (membre connecté) : changer son mot de passe, supprimer son compte.

import { eq, sql } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { db } from '@/db';
import { users } from '@/db/schema';
import { deleteAccountData } from '@/lib/account';
import { requireUser } from '@/lib/auth';
import { activeBookingsOf } from '@/lib/bookings';
import { fieldErrors, FIX_FIELDS, tooManyTries, type FormState } from '@/lib/form';
import { emailCancelled } from '@/lib/notifications';
import { hashPassword, verifyPassword } from '@/lib/password';
import { rateLimit } from '@/lib/rate-limit';
import { createSession, destroySession } from '@/lib/session';
import { changePasswordSchema } from '@/lib/validation';

async function isCurrentPassword(userId: number, password: string): Promise<boolean> {
  const row = await db.query.users.findFirst({ where: eq(users.id, userId), columns: { passwordHash: true } });
  return !!row && (await verifyPassword(password, row.passwordHash));
}

/** Change le mot de passe. Les autres appareils sont déconnectés. */
export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get('currentPassword') ?? '',
    newPassword: formData.get('newPassword') ?? '',
    confirmPassword: formData.get('confirmPassword') ?? '',
  });
  if (!parsed.success) return { error: FIX_FIELDS, fieldErrors: fieldErrors(parsed.error) };

  const limit = await rateLimit('password', user.id);
  if (!limit.allowed) return { error: tooManyTries(limit.retryAfterMin) };

  if (!(await isCurrentPassword(user.id, parsed.data.currentPassword))) {
    return { error: FIX_FIELDS, fieldErrors: { currentPassword: ['Ce mot de passe est incorrect.'] } };
  }

  const [updated] = await db
    .update(users)
    .set({
      passwordHash: await hashPassword(parsed.data.newPassword),
      sessionVersion: sql`${users.sessionVersion} + 1`,
    })
    .where(eq(users.id, user.id))
    .returning({ sessionVersion: users.sessionVersion });
  // Nouvelle session ici, sinon cet appareil serait déconnecté aussi.
  await createSession(user.id, updated.sessionVersion);
  return { success: 'Votre mot de passe a bien été changé. Vos autres appareils ont été déconnectés.' };
}

/** Supprime le compte et toutes ses données. Définitif : on redemande le mot de passe. */
export async function deleteAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const password = formData.get('password');
  if (typeof password !== 'string' || !password) {
    const message = 'Indiquez votre mot de passe pour confirmer.';
    return { error: message, fieldErrors: { password: [message] } };
  }

  const limit = await rateLimit('delete', user.id);
  if (!limit.allowed) return { error: tooManyTries(limit.retryAfterMin) };

  if (!(await isCurrentPassword(user.id, password))) {
    return { error: 'Le mot de passe est incorrect.', fieldErrors: { password: ['Ce mot de passe est incorrect.'] } };
  }

  const affected = await activeBookingsOf(user);
  await deleteAccountData(user.id, user.email);
  emailCancelled(affected, user.role);
  await destroySession();
  redirect('/?ok=compte-supprime');
}
