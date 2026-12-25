'use client';

import { useActionState } from 'react';
import { createReview } from '@/actions/reviews';
import { Field, FieldErrors } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TEXT_MAX } from '@/lib/constants';

/** 1 étoile, 2 étoiles… (lu par les lecteurs d'écran) */
const RATING_LABELS = [
  'Pas du tout satisfait',
  'Peu satisfait',
  'Moyennement satisfait',
  'Satisfait',
  'Très satisfait',
];

/** Donner un avis : des étoiles et un petit mot. Version complète : reviews/ReviewForm.tsx */
export function SimpleReviewForm({ bookingId, helperName }: { bookingId: number; helperName: string }) {
  const [state, action] = useActionState(createReview.bind(null, bookingId), undefined);
  const values = state?.values ?? {};
  const errors = state?.fieldErrors ?? {};
  const prefix = `avis-${bookingId}`;

  if (state?.success) return <Notice>{state.success}</Notice>;

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}

      <fieldset aria-describedby={errors.rating ? `${prefix}-note-erreur` : undefined}>
        <legend className="label">Combien d’étoiles donnez-vous à {helperName} ?</legend>
        <div className="flex gap-2">
          {RATING_LABELS.map((label, index) => {
            const stars = index + 1;
            return (
              <label key={stars} className="simple-choice flex-1 flex-col justify-center gap-0 px-1 text-center">
                <input
                  type="radio"
                  name="rating"
                  value={stars}
                  defaultChecked={values.rating === String(stars)}
                  required
                  className="sr-only"
                />
                <span aria-hidden="true" className="text-brand-700 text-2xl leading-none">
                  ★
                </span>
                <span aria-hidden="true" className="text-lg">
                  {stars}
                </span>
                <span className="sr-only">
                  {stars} sur 5 : {label}
                </span>
              </label>
            );
          })}
        </div>
        <p className="text-ink-soft mt-2 flex justify-between text-sm" aria-hidden="true">
          <span>Pas satisfait</span>
          <span>Très satisfait</span>
        </p>
        <FieldErrors id={`${prefix}-note-erreur`} errors={errors.rating} />
      </fieldset>

      <Field
        label="Un petit mot"
        name="comment"
        id={`${prefix}-commentaire`}
        multiline
        rows={2}
        optional
        maxLength={TEXT_MAX.comment}
        defaultValue={values.comment}
        errors={errors.comment}
      />

      <SubmitButton className="btn btn-primary w-full" pendingLabel="Envoi en cours…">
        Envoyer mon avis
      </SubmitButton>
    </form>
  );
}
