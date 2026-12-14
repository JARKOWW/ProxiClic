'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { forgotPassword, login, register, resetPassword } from '@/actions/auth';
import { ROLES, ROLE_LABELS, type Role } from '@/lib/constants';
import { SubmitButton } from './SubmitButton';
import { BirthDateField, Field, FieldErrors, Notice } from './ui';

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  client: 'Je cherche un voisin pour m’aider avec mon ordinateur, mon téléphone, ma box…',
  helper: 'Je suis à l’aise avec le numérique et je veux aider les habitants de mon quartier.',
};

export function LoginForm() {
  const [state, action] = useActionState(login, undefined);

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        errors={state?.fieldErrors?.password}
      />
      <p>
        <Link href="/mot-de-passe-oublie" className="link">
          Mot de passe oublié ?
        </Link>
      </p>
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Connexion en cours…">
        Se connecter
      </SubmitButton>
      <p className="text-center">
        Pas encore de compte ?{' '}
        <Link href="/inscription" className="link">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ defaultRole }: { defaultRole?: Role }) {
  const [state, action] = useActionState(register, undefined);
  const values = state?.values ?? {};
  const errors = state?.fieldErrors ?? {};
  const [role, setRole] = useState<string | undefined>(values.role ?? defaultRole);

  return (
    <form action={action} className="space-y-6" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}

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
                checked={role === option}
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
        <Field label="Prénom" name="firstName" autoComplete="given-name" required defaultValue={values.firstName} errors={errors.firstName} />
        <Field label="Nom" name="lastName" autoComplete="family-name" required defaultValue={values.lastName} errors={errors.lastName} />
      </div>

      <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" required defaultValue={values.email} errors={errors.email} />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint="Au moins 12 caractères, dont une lettre et un chiffre. Astuce : une petite phrase facile à retenir, par exemple « MonChatAime3Croquettes »."
        errors={errors.password}
      />

      <fieldset className="space-y-5">
        <legend className="text-xl font-bold">Où habitez-vous ?</legend>
        <p className="text-ink-soft -mt-3">
          Seuls votre quartier et votre ville sont visibles des autres membres, jamais votre adresse.
        </p>
        <Field
          label="Quartier"
          name="neighborhood"
          required
          hint="Par exemple : Croix-Rousse, Centre-ville, Les Chartreux…"
          defaultValue={values.neighborhood}
          errors={errors.neighborhood}
        />
        <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
          <Field label="Ville" name="city" autoComplete="address-level2" required defaultValue={values.city} errors={errors.city} />
          <Field
            label="Code postal"
            name="postalCode"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={5}
            required
            defaultValue={values.postalCode}
            errors={errors.postalCode}
          />
        </div>
      </fieldset>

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

export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, undefined);
  if (state?.success) return <Notice>{state.success}</Notice>;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state?.values?.email}
        errors={state?.fieldErrors?.email}
      />
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Envoi en cours…">
        Recevoir un lien par e-mail
      </SubmitButton>
      <p className="text-center">
        <Link href="/connexion" className="link">
          Retour à la connexion
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPassword, undefined);

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <input type="hidden" name="token" value={token} />
      <Field
        label="Nouveau mot de passe"
        hint="Au moins 12 caractères, avec au moins une lettre et un chiffre."
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.newPassword}
      />
      <Field
        label="Confirmez le nouveau mot de passe"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        required
        errors={state?.fieldErrors?.confirmPassword}
      />
      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Enregistrement…">
        Enregistrer mon nouveau mot de passe
      </SubmitButton>
    </form>
  );
}
