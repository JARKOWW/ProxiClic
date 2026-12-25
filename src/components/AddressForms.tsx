'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { acceptBooking } from '@/actions/bookings';
import { updateAddress } from '@/actions/profile';
import { ADDRESS_MAX_LENGTH } from '@/lib/address';
import { SubmitButton } from './SubmitButton';
import { Field, Notice } from './ui';

type Place = { address: string | null; postalCode: string; city: string };

const addressHint = ({ postalCode, city }: Place) =>
  `Numéro et rue, puis l’étage ou l’interphone. « ${postalCode} ${city} » est ajouté automatiquement.`;

type AcceptProps = {
  bookingId: number;
  helperName: string;
  place: Place;
  label?: string;
  /** Bouton de refus, affiché à côté tant que l'adresse n'est pas demandée. */
  children: React.ReactNode;
};

/**
 * Accepter un rendez-vous, en deux temps : le bouton, puis l'adresse où l'aidant est attendu
 * (déjà remplie si elle est connue). À placer dans une grille ou une ligne flexible.
 */
export function AcceptBooking({ bookingId, helperName, place, label = 'Accepter', children }: AcceptProps) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(acceptBooking.bind(null, bookingId), undefined);
  const acceptButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const fieldId = `adresse-${bookingId}`;

  // Le bouton cliqué disparaît : on place le curseur là où la suite se passe, à l'aller comme au retour.
  useEffect(() => {
    if (open) document.getElementById(fieldId)?.focus();
    else if (wasOpen.current) acceptButton.current?.focus();
    wasOpen.current = open;
  }, [open, fieldId]);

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

  return (
    <form action={action} className="bg-brand-50 col-span-full w-full space-y-4 rounded-2xl p-4 sm:p-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label={`À quelle adresse attendez-vous ${helperName} ?`}
        name="address"
        id={fieldId}
        multiline
        rows={2}
        required
        maxLength={ADDRESS_MAX_LENGTH}
        autoComplete="street-address"
        hint={addressHint(place)}
        defaultValue={state?.values?.address ?? place.address ?? undefined}
        errors={state?.fieldErrors?.address}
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

/** Adresse du demandeur, à compléter, corriger ou effacer. */
export function AddressForm({ id, place }: { id: string; place: Place }) {
  const [state, action] = useActionState(updateAddress, undefined);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.success && <Notice>{state.success}</Notice>}
      <Field
        label="Votre adresse"
        name="address"
        id={id}
        multiline
        rows={2}
        maxLength={ADDRESS_MAX_LENGTH}
        autoComplete="street-address"
        hint={addressHint(place)}
        defaultValue={(state?.error ? state.values?.address : undefined) ?? place.address ?? undefined}
        errors={state?.fieldErrors?.address}
      />
      <SubmitButton className="btn btn-primary" pendingLabel="Enregistrement…">
        Enregistrer mon adresse
      </SubmitButton>
    </form>
  );
}
