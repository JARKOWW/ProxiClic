type FieldProps = {
  label: React.ReactNode;
  name: string;
  /** Aide sous le titre du champ. */
  hint?: string;
  errors?: string[];
  /** Ajoute « (facultatif) ». */
  optional?: boolean;
  /** Grande zone de texte au lieu d'une ligne. */
  multiline?: boolean;
  rows?: number;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name'>;

/** Champ de formulaire complet : titre, aide, case, erreurs. Tout est relié pour les lecteurs d'écran. */
export function Field({ label, name, hint, errors, optional, multiline, rows = 5, id, ...props }: FieldProps) {
  // Même champ deux fois sur la page → donner un `id` différent.
  const fieldId = id ?? name;
  const hintId = hint ? `${fieldId}-aide` : undefined;
  const errorId = errors?.length ? `${fieldId}-erreur` : undefined;
  const shared = {
    id: fieldId,
    name,
    className: 'input',
    'aria-invalid': errors?.length ? true : undefined,
    'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined,
  };

  return (
    <div>
      <label htmlFor={fieldId} className="label">
        {label} {optional && <OptionalMark />}
      </label>
      {hint && (
        <span id={hintId} className="hint">
          {hint}
        </span>
      )}
      {multiline ? (
        <textarea
          {...shared}
          rows={rows}
          required={props.required}
          minLength={props.minLength}
          maxLength={props.maxLength}
          placeholder={props.placeholder}
          autoComplete={props.autoComplete}
          autoFocus={props.autoFocus}
          defaultValue={props.defaultValue}
        />
      ) : (
        <input {...props} {...shared} />
      )}
      <FieldErrors id={errorId} errors={errors} />
    </div>
  );
}

/** Erreurs en rouge sous un champ. Rien s'il n'y en a pas. */
export function FieldErrors({ id, errors }: { id?: string; errors?: string[] }) {
  if (!errors?.length) return null;
  return (
    <p id={id} className="field-error">
      <span aria-hidden="true">⚠</span>
      <span>{errors.join(' ')}</span>
    </p>
  );
}

export const OptionalMark = () => <span className="text-ink-soft font-normal">(facultatif)</span>;
