'use client';

import { useActionState } from 'react';
import { deleteAccount } from '@/actions/account';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';

/** Supprimer son compte : mot de passe + question « Voulez-vous vraiment… ? ». */
export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccount, undefined);

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Votre mot de passe, pour confirmer"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state?.fieldErrors?.password}
      />
      <SubmitButton
        className="btn btn-quiet"
        pendingLabel="Suppression…"
        confirm="Voulez-vous vraiment supprimer votre compte ? Toutes vos données seront effacées définitivement."
      >
        Supprimer définitivement mon compte
      </SubmitButton>
    </form>
  );
}
