'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { register } from '@/actions/auth';
import { BirthDateField } from '@/components/ui/BirthDateField';
import { Field, FieldErrors } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { ROLE_LABELS, ROLES, type Role } from '@/lib/constants';
import { LocationFields } from './LocationFields';

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  client: 'Je cherche un voisin pour m’aider avec mon ordinateur, mon téléphone, ma box…',
  helper: 'Je suis à l’aise avec le numérique et je veux aider les habitants de mon quartier.',
};

/** `defaultRole` : rôle déjà coché (lien « Je propose mon aide » de l'accueil). */
export function RegisterForm({ defaultRole }: { defaultRole?: Role }) {
  const [state, action] = useActionState(register, undefined);
  const values = state?.values ?? {};
  const errors = state?.fieldErrors ?? {};
  const initialRole = values.role ?? defaultRole;
  const [role, setRole] = useState<string | undefined>(initialRole);

  return (
    <form action={action} className="space-y-6" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}

      {/* Rôle */}
      <fieldset>
        <legend className="label">Vous êtes…</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ROLES.map((option) => (
            <label
              key={option}
              className="border-line-strong has-checked:border-brand-700 has-checked:bg-brand-100 flex cursor-pointer gap-3 rounded-xl border-2 bg-white p-4"
            >
              <input
                type="radio"
                name="role"
                value={option}
                defaultChecked={initialRole === option}
                onChange={() => setRole(option)}
                required
                className="accent-brand-700 mt-1 h-6 w-6 shrink-0"
              />
              <span>
                <span className="block font-bold">{ROLE_LABELS[option]}</span>
                <span className="text-ink-soft block text-sm">{ROLE_DESCRIPTIONS[option]}</span>
              </span>
            </label>
          ))}
        </div>
        <FieldErrors errors={errors.role} />
      </fieldset>

      {/* Identité */}
      <BirthDateField
        values={values}
        errors={errors.birthDate}
        hint={
          role === 'client'
            ? 'Par exemple : 14 / 3 / 1952. Elle n’est jamais montrée aux autres membres : elle sert à vous proposer l’affichage le plus confortable (affichage simplifié à partir de 45 ans). Vous pourrez en changer à tout moment.'
            : 'Par exemple : 14 / 3 / 2004. Les aidants doivent avoir au moins 18 ans. Elle n’est jamais montrée aux autres membres.'
        }
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label="Prénom"
          name="firstName"
          autoComplete="given-name"
          required
          defaultValue={values.firstName}
          errors={errors.firstName}
        />
        <Field
          label="Nom"
          name="lastName"
          autoComplete="family-name"
          required
          defaultValue={values.lastName}
          errors={errors.lastName}
        />
      </div>

      {/* Connexion */}
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={values.email}
        errors={errors.email}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="Au moins 12 caractères, dont une lettre et un chiffre. Astuce : une petite phrase facile à retenir, par exemple « MonChatAime3Croquettes »."
        errors={errors.password}
      />

      {/* Lieu */}
      <fieldset className="space-y-5">
        <legend className="text-xl font-bold">Où habitez-vous ?</legend>
        <p className="text-ink-soft -mt-3">
          Les autres membres voient seulement votre quartier et votre ville. Votre adresse exacte n’est pas demandée
          ici.
        </p>
        <LocationFields postalCode={values.postalCode} city={values.city} errors={errors} />
        <Field
          label="Quartier"
          name="neighborhood"
          required
          hint="Par exemple : Croix-Rousse, Centre-ville, Les Chartreux…"
          defaultValue={values.neighborhood}
          errors={errors.neighborhood}
        />
      </fieldset>

      {/* CGU et données personnelles */}
      <div>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="acceptTerms"
            required
            aria-describedby={errors.acceptTerms ? 'acceptTerms-erreur' : undefined}
            className="accent-brand-700 mt-1 h-6 w-6 shrink-0"
          />
          <span>
            J’ai lu et j’accepte les{' '}
            <Link href="/cgu" className="link" target="_blank">
              conditions d’utilisation
            </Link>
            , notamment les règles de sécurité.
          </span>
        </label>
        <FieldErrors id="acceptTerms-erreur" errors={errors.acceptTerms} />
      </div>
      <p className="text-ink-soft text-sm">
        Vos informations servent uniquement à créer votre compte et à vous mettre en relation avec des voisins. Vous
        pouvez les télécharger ou supprimer votre compte à tout moment. Pour en savoir plus :{' '}
        <Link href="/confidentialite" className="link" target="_blank">
          politique de confidentialité
        </Link>
        .
      </p>

      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Création du compte…">
        Créer mon compte
      </SubmitButton>
      <p className="text-center">
        Vous avez déjà un compte ?{' '}
        <Link href="/connexion" className="link">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
