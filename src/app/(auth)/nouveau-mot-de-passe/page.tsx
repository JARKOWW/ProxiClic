import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/account/ResetPasswordForm';
import { peekAuthToken } from '@/lib/tokens';

// no-referrer : le jeton est dans l'adresse, il ne doit pas partir vers un autre site.
export const metadata: Metadata = { title: 'Nouveau mot de passe', referrer: 'no-referrer' };

/** Ouverte depuis le lien reçu par e-mail (?jeton=…). */
export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ jeton?: string }> }) {
  const { jeton } = await searchParams;
  const valid = typeof jeton === 'string' && (await peekAuthToken(jeton, 'reset-password'));

  return (
    <div className="mx-auto max-w-md">
      <h1 className="page-title">Nouveau mot de passe</h1>
      {valid ? (
        <>
          <p className="page-lead">Choisissez votre nouveau mot de passe. Vous serez ensuite connecté.</p>
          <div className="card mt-8">
            <ResetPasswordForm token={jeton} />
          </div>
        </>
      ) : (
        <>
          <p className="page-lead">
            Ce lien n’est plus valable : il a peut-être déjà servi, ou il date de plus d’une heure.
          </p>
          <Link href="/mot-de-passe-oublie" className="btn btn-primary btn-lg mt-8">
            Demander un nouveau lien
          </Link>
        </>
      )}
    </div>
  );
}
