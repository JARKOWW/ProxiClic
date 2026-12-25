'use client';

import { useActionState, useState } from 'react';
import { replyToReview } from '@/actions/reviews';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TEXT_MAX } from '@/lib/constants';

/** L'aidant répond à un avis : un bouton, puis le formulaire. Une seule réponse par avis. */
export function ReplyForm({ reviewId, authorName }: { reviewId: number; authorName: string }) {
  const [state, action] = useActionState(replyToReview.bind(null, reviewId), undefined);
  const [open, setOpen] = useState(false);

  if (state?.success) return <Notice>{state.success}</Notice>;

  if (!open) {
    return (
      <button type="button" className="btn btn-secondary" onClick={() => setOpen(true)}>
        <span aria-hidden="true">↩</span> Répondre à {authorName}
      </button>
    );
  }

  return (
    <form action={action} className="space-y-3">
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field
        label={`Votre réponse à ${authorName}`}
        name="reply"
        id={`reponse-${reviewId}`}
        multiline
        rows={3}
        required
        minLength={2}
        maxLength={TEXT_MAX.reply}
        autoFocus
        hint="Elle sera visible par tous sous l’avis et ne pourra plus être modifiée."
        placeholder="Merci pour votre accueil…"
        defaultValue={state?.values?.reply}
      />
      <div className="flex flex-wrap gap-3">
        <SubmitButton pendingLabel="Envoi…">Publier ma réponse</SubmitButton>
        <button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>
          Annuler
        </button>
      </div>
    </form>
  );
}
