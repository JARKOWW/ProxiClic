'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { forgotPassword } from '@/actions/auth';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';

/** Mot de passe oublié, étape 1 : demander le lien par e-mail. */
export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, undefined);
  if (state?.success) return <Notice>{state.success}</Notice>;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Envoi en cours…">
        Recevoir un lien par e-mail
      </SubmitButton>
      <p className="text-center">
        <Link href="/connexion" className="link">
          Retour à la connexion
        </Link>
      </p>
    </form>
  );
}
