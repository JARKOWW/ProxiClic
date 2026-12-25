'use client';

import { useActionState } from 'react';
import { resendVerification } from '@/actions/auth';
import { SubmitButton } from '@/components/ui/SubmitButton';

/** Bandeau jaune tant que l'e-mail n'est pas confirmé, avec un bouton pour renvoyer le lien. */
export function VerifyEmailBanner({ email }: { email: string }) {
  const [state, action] = useActionState(resendVerification, undefined);
  const answer = state?.success ?? state?.error;

  return (
    <div role="note" className="bg-warn-bg text-warn-ink px-4 py-3 text-center">
      {answer ? (
        <p className="font-bold" role="status">
          {answer}
        </p>
      ) : (
        <form action={action} className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <p>
            <strong>Confirmez votre adresse e-mail</strong> en ouvrant le lien envoyé à {email}. C’est nécessaire pour
            publier une demande ou proposer votre aide.
          </p>
          <SubmitButton className="btn btn-quiet min-h-10 py-1.5 text-sm" pendingLabel="Envoi…">
            Renvoyer l’e-mail
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
