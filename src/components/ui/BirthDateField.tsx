import { FieldErrors, OptionalMark } from './Field';

type Props = {
  /** Ce que la personne a tapé (après une erreur). */
  values?: { birthDay?: string; birthMonth?: string; birthYear?: string };
  /** Date déjà enregistrée, AAAA-MM-JJ. */
  saved?: string | null;
  errors?: string[];
  hint: string;
  optional?: boolean;
};

/** 03 → « 3 » */
const withoutZero = (part?: string) => (part ? String(Number(part)) : '');

/** Date de naissance en trois cases : jour, mois, année. Plus simple qu'un calendrier. */
export function BirthDateField({ values, saved, errors, hint, optional }: Props) {
  const [savedYear, savedMonth, savedDay] = saved?.split('-') ?? [];
  const invalid = errors?.length ? true : undefined;
  const boxes = [
    {
      name: 'birthDay',
      label: 'Jour',
      autoComplete: 'bday-day',
      maxLength: 2,
      width: 'w-20',
      value: values?.birthDay ?? withoutZero(savedDay),
    },
    {
      name: 'birthMonth',
      label: 'Mois',
      autoComplete: 'bday-month',
      maxLength: 2,
      width: 'w-20',
      value: values?.birthMonth ?? withoutZero(savedMonth),
    },
    {
      name: 'birthYear',
      label: 'Année',
      autoComplete: 'bday-year',
      maxLength: 4,
      width: 'w-28',
      value: values?.birthYear ?? savedYear ?? '',
    },
  ];

  return (
    <fieldset aria-describedby={invalid ? 'naissance-aide naissance-erreur' : 'naissance-aide'}>
      <legend className="label">Date de naissance {optional && <OptionalMark />}</legend>
      <p id="naissance-aide" className="hint">
        {hint}
      </p>
      <div className="flex flex-wrap gap-4">
        {boxes.map((box) => (
          <div key={box.name}>
            <label htmlFor={box.name} className="mb-1 block font-bold">
              {box.label}
            </label>
            <input
              id={box.name}
              name={box.name}
              inputMode="numeric"
              autoComplete={box.autoComplete}
              maxLength={box.maxLength}
              defaultValue={box.value}
              required={!optional}
              aria-invalid={invalid}
              className={`input ${box.width}`}
            />
          </div>
        ))}
      </div>
      <FieldErrors id="naissance-erreur" errors={errors} />
    </fieldset>
  );
}
