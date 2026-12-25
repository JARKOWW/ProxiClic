'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { acceptBooking } from '@/actions/bookings';
import { AddressField } from '@/components/account/AddressForm';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { Place } from '@/lib/address';

type Props = {
  bookingId: number;
  helperName: string;
  place: Place;
  label?: string;
  /** Bouton « Refuser », affiché à côté au début. */
  children: React.ReactNode;
};

/**
 * Accepter un rendez-vous en deux temps : 1. bouton « Accepter »  2. adresse où l'aidant doit venir.
 * À mettre dans une grille ou une ligne flexible.
 */
export function AcceptBooking({ bookingId, helperName, place, label = 'Accepter', children }: Props) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(acceptBooking.bind(null, bookingId), undefined);
  const fieldId = `adresse-${bookingId}`;

  // Le bouton cliqué disparaît → on place le curseur au bon endroit, à l'aller comme au retour.
  const acceptButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) document.getElementById(fieldId)?.focus();
    else if (wasOpen.current) acceptButton.current?.focus();
    wasOpen.current = open;
  }, [open, fieldId]);

  // 1. Le bouton
  if (!open) {
    return (
      <>
        <button type="button" ref={acceptButton} className="btn btn-primary" onClick={() => setOpen(true)}>
          {label}
        </button>
        {children}
      </>
    );
  }

  // 2. L'adresse
  return (
    <form action={action} className="bg-brand-50 col-span-full w-full space-y-4 rounded-2xl p-4 sm:p-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <AddressField
        id={fieldId}
        label={`À quelle adresse attendez-vous ${helperName} ?`}
        place={place}
        state={state}
        required
      />
      <p>
        <span aria-hidden="true">🔒 </span>Seuls les aidants que vous acceptez voient votre adresse.
      </p>
      <div className="flex flex-wrap gap-3">
        <SubmitButton className="btn btn-primary grow" pendingLabel="Confirmation…">
          Confirmer le rendez-vous
        </SubmitButton>
        <button type="button" className="btn btn-quiet grow" onClick={() => setOpen(false)}>
          Retour
        </button>
      </div>
    </form>
  );
}
