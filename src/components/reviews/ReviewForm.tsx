'use client';

import { useActionState, useState } from 'react';
import { createReview } from '@/actions/reviews';
import { Field, OptionalMark } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TEXT_MAX } from '@/lib/constants';
import { REVIEW_TAG_KEYS, REVIEW_TAGS } from '@/lib/review-tags';
import { PhotoPicker, usePhotos } from './PhotoPicker';

/** Donner un avis : note, compliments, commentaire, photos. Version simplifiée : simple/SimpleReviewForm.tsx */
export function ReviewForm({ bookingId, helperName }: { bookingId: number; helperName: string }) {
  const [state, action] = useActionState(createReview.bind(null, bookingId), undefined);
  const photoPicker = usePhotos();
  const prefix = `note-${bookingId}`;

  if (state?.success) return <Notice>{state.success}</Notice>;

  /** Ajoute les photos réduites au formulaire, puis envoie. */
  function submit(formData: FormData) {
    for (const photo of photoPicker.photos) formData.append('photos', photo.file);
    action(formData);
  }

  return (
    <form action={submit} className="bg-brand-50 space-y-5 rounded-xl p-4">
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <StarPicker helperName={helperName} />
      <TagPicker />
      <Field
        label="Votre commentaire"
        name="comment"
        id={`${prefix}-commentaire`}
        multiline
        rows={3}
        optional
        maxLength={TEXT_MAX.comment}
        placeholder="Quelques mots pour remercier votre voisin et aider les autres à choisir…"
        defaultValue={state?.values?.comment}
      />
      <PhotoPicker id={`${prefix}-photos`} {...photoPicker} />
      <SubmitButton pendingLabel="Envoi…">Publier mon avis</SubmitButton>
    </form>
  );
}

// ─── Note ───

const RATING_LABELS = ['Très décevant', 'Décevant', 'Correct', 'Très bien', 'Excellent'];

function StarPicker({ helperName }: { helperName: string }) {
  const [rating, setRating] = useState(0);

  return (
    <fieldset>
      <legend className="label">Comment s’est passée l’aide de {helperName} ?</legend>
      <div className="flex flex-wrap items-center gap-1">
        {RATING_LABELS.map((label, index) => {
          const stars = index + 1;
          const filled = stars <= rating;
          return (
            <label
              key={stars}
              className="has-focus-visible:outline-ink flex h-12 w-12 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-3"
            >
              <input
                type="radio"
                name="rating"
                value={stars}
                checked={rating === stars}
                onChange={() => setRating(stars)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`text-4xl leading-none ${filled ? 'text-brand-700' : 'text-line-strong'}`}
              >
                {filled ? '★' : '☆'}
              </span>
              <span className="sr-only">
                {stars} {stars > 1 ? 'étoiles' : 'étoile'} sur 5 — {label}
              </span>
            </label>
          );
        })}
        <span className="ml-2 font-bold" aria-hidden="true">
          {rating > 0 ? RATING_LABELS[rating - 1] : 'Choisissez une note'}
        </span>
      </div>
    </fieldset>
  );
}

// ─── Compliments (liste dans lib/review-tags.ts) ───

function TagPicker() {
  const [selected, setSelected] = useState<string[]>([]);
  const toggle = (tag: string) =>
    setSelected((current) => (current.includes(tag) ? current.filter((other) => other !== tag) : [...current, tag]));

  return (
    <fieldset>
      <legend className="label">
        Ce que vous avez apprécié <OptionalMark />
      </legend>
      <div className="flex flex-wrap gap-2">
        {REVIEW_TAG_KEYS.map((tag) => {
          const checked = selected.includes(tag);
          return (
            <label
              key={tag}
              className={`has-focus-visible:outline-ink flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 px-4 font-bold has-focus-visible:outline-3 ${
                checked ? 'border-brand-700 bg-brand-700 text-white' : 'border-line-strong hover:bg-brand-100 bg-white'
              }`}
            >
              <input
                type="checkbox"
                name="tags"
                value={tag}
                checked={checked}
                onChange={() => toggle(tag)}
                className="sr-only"
              />
              <span aria-hidden="true">{REVIEW_TAGS[tag].icon}</span>
              {REVIEW_TAGS[tag].label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
