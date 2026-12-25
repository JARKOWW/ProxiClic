import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/account/ForgotPasswordForm';
import { Flash } from '@/components/layout/Flash';

export const metadata: Metadata = { title: 'Mot de passe oublié' };

/** « Mot de passe oublié » : envoie un lien par e-mail. */
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  return (
    <div className="mx-auto max-w-md">
      <Flash code={ok} />
      <h1 className="page-title">Mot de passe oublié</h1>
      <p className="page-lead">
        Indiquez l’adresse e-mail de votre compte. Nous vous enverrons un lien pour choisir un nouveau mot de passe.
      </p>
      <div className="card mt-8">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
