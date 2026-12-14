'use client';

import { useActionState } from 'react';
import { adminDeleteUser } from '@/actions/admin';
import { SubmitButton } from './SubmitButton';

/** Suppression définitive d'un compte depuis l'administration (confirmation en tapant SUPPRIMER). */
export function AdminDeleteUser({ userId, name }: { userId: number; name: string }) {
  const [state, action] = useActionState(adminDeleteUser.bind(null, userId), undefined);
  return (
    <details className="mt-2">
      <summary className="text-brand-700 cursor-pointer text-sm font-bold">Supprimer définitivement</summary>
      <form action={action} className="mt-2 flex flex-wrap items-end gap-2">
        <label className="text-sm">
          Tapez <strong>SUPPRIMER</strong> pour effacer le compte de {name} et toutes ses données
          <input name="confirm" className="input mt-1 min-h-10 py-1.5" autoComplete="off" />
        </label>
        <SubmitButton className="btn btn-quiet min-h-10 py-1.5 text-sm" pendingLabel="Suppression…">
          Supprimer
        </SubmitButton>
        {state?.error && (
          <p role="alert" className="text-brand-700 w-full text-sm font-bold">
            {state.error}
          </p>
        )}
      </form>
    </details>
  );
}
