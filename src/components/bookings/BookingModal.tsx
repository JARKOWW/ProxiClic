'use client';

import { useActionState, useMemo, useRef, useState } from 'react';
import { createBooking } from '@/actions/bookings';
import { Field } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { DURATION_LABELS, DURATIONS, TEXT_MAX, TIME_SLOTS } from '@/lib/constants';

type Props = { requestId: number; requestTitle: string; clientName: string; availability: string | null };

/** Bouton « Proposer un rendez-vous » (aidant) et sa fenêtre : jour, heure, durée, petit mot. */
export function BookingModal({ requestId, requestTitle, clientName, availability }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [state, action] = useActionState(createBooking.bind(null, requestId), undefined);

  // Calculé à l'ouverture seulement : dépend de la date du jour.
  const days = useMemo(() => (open ? upcomingDays() : []), [open]);
  const selectedDay = days.find((day) => day.value === date);

  function show() {
    setOpen(true);
    dialogRef.current?.showModal();
  }

  return (
    <>
      <button type="button" className="btn btn-primary btn-lg" onClick={show}>
        <span aria-hidden="true">📅</span> Proposer un rendez-vous
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="rdv-titre"
        onClose={() => setOpen(false)}
        className="m-auto w-[min(100%-1.5rem,42rem)] rounded-2xl p-0 shadow-2xl"
      >
        {open && (
          <form action={action} className="flex max-h-[90vh] flex-col">
            {/* Titre */}
            <div className="border-line flex items-start justify-between gap-4 border-b p-5">
              <div>
                <h2 id="rdv-titre" className="text-2xl">
                  Proposer un rendez-vous
                </h2>
                <p className="text-ink-soft mt-1">
                  {clientName} · {requestTitle}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-quiet shrink-0 px-4"
                onClick={() => dialogRef.current?.close()}
                aria-label="Fermer la fenêtre"
              >
                ✕
              </button>
            </div>

            {/* Choix */}
            <div className="space-y-6 overflow-y-auto p-5">
              {state?.error && <Notice tone="error">{state.error}</Notice>}
              {availability && (
                <Notice tone="info">
                  Disponibilités indiquées par {clientName} : <span className="font-normal">{availability}</span>
                </Notice>
              )}

              {/* Jour et heure sont des boutons : ces champs cachés les envoient au serveur. */}
              <input type="hidden" name="date" value={date} />
              <input type="hidden" name="time" value={time} />
              <DayPicker days={days} selected={date} onSelect={setDate} />
              <TimePicker selected={time} onSelect={setTime} />

              <div>
                <label htmlFor="durationMin" className="label">
                  3. Durée estimée
                </label>
                <select
                  id="durationMin"
                  name="durationMin"
                  className="input"
                  defaultValue={state?.values?.durationMin ?? '60'}
                >
                  {DURATIONS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {DURATION_LABELS[minutes]}
                    </option>
                  ))}
                </select>
              </div>
              <Field
                label={`4. Un mot pour ${clientName}`}
                name="message"
                multiline
                rows={3}
                optional
                maxLength={TEXT_MAX.bookingNote}
                placeholder="Présentez-vous en quelques mots…"
                defaultValue={state?.values?.message}
              />
            </div>

            {/* Résumé et envoi */}
            <div className="border-line bg-brand-50 flex flex-col gap-3 border-t p-5 sm:flex-row sm:items-center sm:justify-between">
              <p aria-live="polite" className="font-bold">
                {selectedDay && time
                  ? `${selectedDay.full} à ${time.replace(':', ' h ')}`
                  : 'Sélectionnez un jour et une heure.'}
              </p>
              <SubmitButton pendingLabel="Envoi…">Envoyer ma proposition</SubmitButton>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}

// ─── Jours ───

const DAYS_SHOWN = 14;

type Day = { value: string; weekday: string; day: string; month: string; full: string };

/** Les 14 prochains jours, à partir de demain. */
function upcomingDays(): Day[] {
  const twoDigits = (n: number) => String(n).padStart(2, '0');
  return Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index + 1);
    return {
      value: `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`,
      weekday: date.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''),
      day: String(date.getDate()),
      month: date.toLocaleDateString('fr-FR', { month: 'short' }),
      full: date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
    };
  });
}

/** Couleurs d'un bouton de choix. */
const choiceStyle = (selected: boolean) =>
  selected ? 'border-brand-700 bg-brand-700 text-white' : 'border-line-strong hover:bg-brand-100 bg-white';

type PickerProps = { selected: string; onSelect: (value: string) => void };

function DayPicker({ days, selected, onSelect }: PickerProps & { days: Day[] }) {
  return (
    <fieldset>
      <legend className="label">1. Choisissez un jour</legend>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {days.map((day) => (
          <button
            key={day.value}
            type="button"
            aria-pressed={selected === day.value}
            aria-label={day.full}
            onClick={() => onSelect(day.value)}
            className={`flex min-h-20 cursor-pointer flex-col items-center justify-center rounded-xl border-2 px-1 py-2 ${choiceStyle(selected === day.value)}`}
          >
            <span className="text-sm capitalize">{day.weekday}</span>
            <span className="text-2xl leading-none font-bold">{day.day}</span>
            <span className="text-sm">{day.month}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

// ─── Heures (liste dans lib/constants.ts → TIME_SLOTS) ───

function TimePicker({ selected, onSelect }: PickerProps) {
  return (
    <fieldset>
      <legend className="label">2. Choisissez une heure</legend>
      <div className="space-y-3">
        {Object.entries(TIME_SLOTS).map(([period, slots]) => (
          <div key={period} className="flex flex-wrap items-center gap-2">
            <span className="text-ink-soft w-24 text-sm font-bold">{period}</span>
            {slots.map((slot) => (
              <button
                key={slot}
                type="button"
                aria-pressed={selected === slot}
                onClick={() => onSelect(slot)}
                className={`min-h-12 min-w-20 cursor-pointer rounded-xl border-2 px-3 font-bold ${choiceStyle(selected === slot)}`}
              >
                {slot.replace(':', ' h ')}
              </button>
            ))}
          </div>
        ))}
      </div>
    </fieldset>
  );
}
