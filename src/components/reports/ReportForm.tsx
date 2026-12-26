'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { createReport } from '@/actions/reports';
import { Field, FieldErrors } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { REPORT_REASON_KEYS, REPORT_REASONS, TEXT_MAX, type ReportType } from '@/lib/constants';

/** Raison + explication. Une fois envoyé, le formulaire laisse la place au merci. */
export function ReportForm({ type, id, back }: { type: ReportType; id: number; back: string }) {
  const [state, action] = useActionState(createReport.bind(null, type, id), undefined);
  const values = state?.values ?? {};
  const errors = state?.fieldErrors ?? {};

  if (state?.success) {
    return (
      <div className="space-y-5">
        <Notice>{state.success}</Notice>
        <Link href={back} className="btn btn-primary btn-lg w-full">
          Retour
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-6" noValidate>
      {state?.error && <Notice tone="error">{state.error}</Notice>}

      <fieldset aria-describedby={errors.reason ? 'reason-erreur' : undefined}>
        <legend className="label">Pour quelle raison ?</legend>
        <div className="space-y-2">
          {REPORT_REASON_KEYS.map((key) => (
            <label key={key} className="simple-choice">
              <input
                type="radio"
                name="reason"
                value={key}
                defaultChecked={values.reason === key}
                required
                className="accent-brand-700 h-5 w-5 shrink-0"
              />
              {REPORT_REASONS[key]}
            </label>
          ))}
        </div>
        <FieldErrors id="reason-erreur" errors={errors.reason} />
      </fieldset>

      <Field
        label="Que s’est-il passé ?"
        name="details"
        multiline
        rows={4}
        optional
        maxLength={TEXT_MAX.reportDetails}
        hint="Quelques mots suffisent. Obligatoire si vous choisissez « Autre raison »."
        defaultValue={values.details}
        errors={errors.details}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <SubmitButton className="btn btn-primary btn-lg" pendingLabel="Envoi en cours…">
          Envoyer le signalement
        </SubmitButton>
        <Link href={back} className="btn btn-quiet btn-lg">
          Annuler
        </Link>
      </div>
    </form>
  );
}
