'use client';

import { useActionState } from 'react';
import { updateAddress } from '@/actions/profile';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { Place } from '@/lib/address';
import { TEXT_MAX } from '@/lib/constants';
import type { FormState } from '@/lib/form';

/** Adresse du demandeur : à remplir, corriger ou vider. */
export function AddressForm({ id, place }: { id: string; place: Place }) {
  const [state, action] = useActionState(updateAddress, undefined);

  return (
    <form action={action} className="space-y-4" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.success && <Notice>{state.success}</Notice>}
      <AddressField id={id} label="Votre adresse" place={place} state={state} />
      <SubmitButton className="btn btn-primary" pendingLabel="Enregistrement…">
        Enregistrer mon adresse
      </SubmitButton>
    </form>
  );
}

type FieldProps = { id: string; label: string; place: Place; state: FormState; required?: boolean };

/** Champ adresse seul. Sert aussi quand on accepte un rendez-vous (bookings/AcceptBooking.tsx). */
export function AddressField({ id, label, place, state, required }: FieldProps) {
  return (
    <Field
      label={label}
      name="address"
      id={id}
      multiline
      rows={2}
      required={required}
      maxLength={TEXT_MAX.address}
      autoComplete="street-address"
      hint={`Numéro et rue, puis l’étage ou l’interphone. « ${place.postalCode} ${place.city} » est ajouté automatiquement.`}
      defaultValue={state?.values?.address ?? place.address ?? undefined}
      errors={state?.fieldErrors?.address}
    />
  );
}
