'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login } from '@/actions/auth';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);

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
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state?.fieldErrors?.password}
      />
      <p>
        <Link href="/mot-de-passe-oublie" className="link">
          Mot de passe oublié ?
        </Link>
      </p>
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Connexion en cours…">
        Se connecter
      </SubmitButton>
      <p className="text-center">
        Pas encore de compte ?{' '}
        <Link href="/inscription" className="link">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
