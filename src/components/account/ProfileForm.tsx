'use client';

import { useActionState } from 'react';
import { updateProfile } from '@/actions/profile';
import { BirthDateField } from '@/components/ui/BirthDateField';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { SessionUser } from '@/lib/auth';
import { TEXT_MAX } from '@/lib/constants';
import { LocationFields } from './LocationFields';

type TextField =
  'firstName' | 'lastName' | 'neighborhood' | 'city' | 'postalCode' | 'address' | 'phone' | 'bio' | 'skills';

/** `cities` = villes du code postal actuel du membre. */
export function ProfileForm({ user, cities }: { user: SessionUser; cities: string[] }) {
  const [state, action] = useActionState(updateProfile, undefined);
  const errors = state?.fieldErrors ?? {};
  // Après une erreur : ce qui a été tapé. Sinon : ce qui est enregistré.
  const value = (name: TextField) => state?.values?.[name] ?? user[name] ?? '';

  return (
    <form action={action} className="space-y-6" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.success && <Notice>{state.success}</Notice>}

      {/* Identité */}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Prénom"
          name="firstName"
          autoComplete="given-name"
          required
          defaultValue={value('firstName')}
          errors={errors.firstName}
        />
        <Field
          label="Nom"
          name="lastName"
          autoComplete="family-name"
          required
          defaultValue={value('lastName')}
          errors={errors.lastName}
        />
      </div>
      <Field
        label="Téléphone"
        name="phone"
        type="tel"
        autoComplete="tel"
        optional
        hint="Communiqué uniquement à la personne avec qui un rendez-vous est confirmé."
        defaultValue={value('phone')}
        errors={errors.phone}
      />
      <BirthDateField
        values={state?.values}
        saved={user.birthDate}
        errors={errors.birthDate}
        optional={!user.birthDate}
        hint={
          user.role === 'client'
            ? 'Jamais montrée aux autres membres. Si vous la modifiez, l’affichage est choisi de nouveau selon votre âge (affichage simplifié à partir de 45 ans).'
            : 'Jamais montrée aux autres membres.'
        }
      />

      {/* Lieu */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold">Où habitez-vous ?</legend>
        <LocationFields postalCode={value('postalCode')} city={value('city')} cities={cities} errors={errors} />
        <Field
          label="Quartier"
          name="neighborhood"
          required
          defaultValue={value('neighborhood')}
          errors={errors.neighborhood}
        />
        {user.role === 'client' && (
          <Field
            label="Adresse"
            name="address"
            multiline
            rows={2}
            optional
            maxLength={TEXT_MAX.address}
            autoComplete="street-address"
            hint="Numéro et rue, puis l’étage ou l’interphone. Montrée uniquement à l’aidant dont vous avez accepté le rendez-vous."
            defaultValue={value('address')}
            errors={errors.address}
          />
        )}
      </fieldset>

      {/* Présentation */}
      <Field
        label="Présentation"
        name="bio"
        multiline
        rows={4}
        optional
        maxLength={TEXT_MAX.bio}
        hint={
          user.role === 'helper'
            ? 'Quelques mots pour mettre en confiance les personnes que vous aiderez.'
            : 'Quelques mots sur vous et votre aisance avec le numérique.'
        }
        defaultValue={value('bio')}
        errors={errors.bio}
      />
      {user.role === 'helper' && (
        <Field
          label="Vos compétences"
          name="skills"
          optional
          maxLength={TEXT_MAX.skills}
          hint="Séparées par des virgules. Par exemple : imprimantes, Wi-Fi, smartphones Android."
          defaultValue={value('skills')}
          errors={errors.skills}
        />
      )}

      <SubmitButton className="btn btn-primary btn-lg" pendingLabel="Enregistrement…">
        Enregistrer mon profil
      </SubmitButton>
    </form>
  );
}
