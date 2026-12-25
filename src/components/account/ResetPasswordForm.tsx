'use client';

import { useActionState } from 'react';
import { resetPassword } from '@/actions/auth';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';

/** Mot de passe oublié, étape 2 : choisir le nouveau. `token` = jeton du lien reçu. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, undefined);

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <input type="hidden" name="token" value={token} />
      <Field
        label="Nouveau mot de passe"
        hint="Au moins 12 caractères, avec au moins une lettre et un chiffre."
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.newPassword}
      />
      <Field
        label="Confirmez le nouveau mot de passe"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.confirmPassword}
      />
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Enregistrement…">
        Enregistrer mon nouveau mot de passe
      </SubmitButton>
    </form>
  );
}
