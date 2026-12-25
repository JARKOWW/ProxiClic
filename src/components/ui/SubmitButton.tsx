'use client';

import { useFormStatus } from 'react-dom';

type Props = {
  children: React.ReactNode;
  /** Texte pendant l'envoi. */
  pendingLabel?: string;
  className?: string;
  /** Question posée avant l'envoi (« Voulez-vous vraiment… ? »). */
  confirm?: string;
};

/** Bouton d'envoi d'un formulaire. Bloqué pendant l'envoi : pas de double clic. */
export function SubmitButton({
  children,
  pendingLabel = 'Veuillez patienter…',
  className = 'btn btn-primary',
  confirm,
}: Props) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {pending ? pendingLabel : children}
    </button>
  );
}
