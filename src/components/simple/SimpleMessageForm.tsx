'use client';

import { useActionState } from 'react';
import { sendMessageForm } from '@/actions/messages';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { TEXT_MAX } from '@/lib/constants';

/** Répondre à un message, sans ouvrir le chat. */
export function SimpleMessageForm({ conversationId, otherName }: { conversationId: number; otherName: string }) {
  const [state, action] = useActionState(sendMessageForm.bind(null, conversationId), undefined);

  return (
    <form action={action} className="space-y-3" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      {state?.success && <Notice>{state.success}</Notice>}
      <Field
        label={`Votre réponse à ${otherName}`}
        name="body"
        id={`message-${conversationId}`}
        multiline
        rows={2}
        required
        maxLength={TEXT_MAX.message}
        defaultValue={state?.values?.body}
      />
      <SubmitButton className="btn btn-primary w-full" pendingLabel="Envoi en cours…">
        Envoyer
      </SubmitButton>
    </form>
  );
}
