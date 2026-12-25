'use client';

import { useActionState } from 'react';
import { createSimpleRequest } from '@/actions/requests';
import { Field, FieldErrors } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { CATEGORIES, CATEGORY_KEYS, TEXT_MAX } from '@/lib/constants';

/** Demander de l'aide en deux questions : quel appareil, quel problème. */
export function SimpleRequestForm() {
  const [state, action] = useActionState(createSimpleRequest, undefined);
  const values = state?.values ?? {};
  const errors = state?.fieldErrors ?? {};

  return (
    <form action={action} className="space-y-6" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}

      <fieldset aria-describedby={errors.category ? 'category-erreur' : undefined}>
        <legend className="label">Pour quel appareil ?</legend>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORY_KEYS.map((key) => (
            <label key={key} className="simple-choice min-h-20 flex-col justify-center gap-1 text-center">
              <input
                type="radio"
                name="category"
                value={key}
                defaultChecked={values.category === key}
                required
                className="sr-only"
              />
              <span aria-hidden="true" className="text-2xl leading-none">
                {CATEGORIES[key].icon}
              </span>
              <span className="text-base leading-tight">{CATEGORIES[key].label}</span>
            </label>
          ))}
        </div>
        <FieldErrors id="category-erreur" errors={errors.category} />
      </fieldset>

      <Field
        label="Que se passe-t-il ?"
        name="description"
        multiline
        rows={3}
        required
        maxLength={TEXT_MAX.description}
        placeholder="Par exemple : mon imprimante n’imprime plus."
        defaultValue={values.description}
        errors={errors.description}
      />

      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Envoi en cours…">
        Envoyer ma demande
      </SubmitButton>
    </form>
  );
}
