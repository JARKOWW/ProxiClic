'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Field, FieldErrors } from '@/components/ui/Field';
import { samePlace } from '@/lib/text';

type Props = {
  postalCode?: string;
  city?: string;
  /** Villes du code postal déjà enregistré (profil) : liste prête dès l'ouverture. */
  cities?: string[];
  errors: Record<string, string[] | undefined>;
};

/**
 * Code postal, puis ville à choisir dans la liste officielle : tout le monde l'écrit pareil.
 * Pas de JavaScript ou pas de réseau → la ville reste un champ libre, vérifié par le serveur (lib/communes.ts).
 */
export function LocationFields({
  postalCode: savedPostalCode = '',
  city: savedCity = '',
  cities: savedCities,
  errors,
}: Props) {
  const [postalCode, setPostalCode] = useState(savedPostalCode);
  const [city, setCity] = useState(savedCities ? pickCity(savedCities, savedCity) : savedCity);
  const [found, setFound] = useState(savedCities ? { postalCode: savedPostalCode, cities: savedCities } : null);

  // Villes du code postal affiché. null = pas encore cherché.
  const cities = found?.postalCode === postalCode ? found.cities : null;
  const complete = /^\d{5}$/.test(postalCode);

  // 5 chiffres tapés → on demande les villes au serveur.
  useEffect(() => {
    if (!complete || cities) return;
    const controller = new AbortController();
    fetch(`/api/communes?cp=${postalCode}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: { cities: string[] }) => {
        setFound({ postalCode, cities: data.cities });
        setCity((typed) => pickCity(data.cities, typed));
      })
      .catch(() => {}); // Pas grave : le champ libre reste affiché.
    return () => controller.abort();
  }, [postalCode, complete, cities]);

  const unknown = cities?.length === 0;
  const several = !!cities && cities.length > 1;

  let postalCodeErrors = errors.postalCode;
  if (unknown) {
    postalCodeErrors = [
      'Ce code postal n’existe pas. À Paris, Lyon et Marseille, il se termine par l’arrondissement, par exemple 69003.',
    ];
  } else if (complete && cities) {
    postalCodeErrors = undefined;
  }

  return (
    <div className="grid gap-5 sm:grid-cols-[12rem_1fr]">
      <Field
        label="Code postal"
        name="postalCode"
        inputMode="numeric"
        autoComplete="postal-code"
        required
        value={postalCode}
        onChange={(event) => setPostalCode(event.target.value.replace(/\D/g, '').slice(0, 5))}
        errors={postalCodeErrors}
      />
      {cities && !unknown ? (
        <CitySelect cities={cities} city={city} onChange={setCity} errors={city ? undefined : errors.city} />
      ) : (
        <Field
          label="Ville"
          name="city"
          autoComplete="address-level2"
          required
          value={city}
          onChange={(event) => setCity(event.target.value)}
          errors={errors.city}
        />
      )}
      {/* Pour les lecteurs d'écran */}
      <p role="status" className="sr-only">
        {cities?.length === 1 && `Ville : ${cities[0]}`}
        {several && `${cities.length} villes ont ce code postal. Choisissez la vôtre dans la liste.`}
      </p>
    </div>
  );
}

/** Ville à choisir d'office : la seule possible, ou celle déjà tapée si elle est dans la liste. */
const pickCity = (cities: string[], typed: string) =>
  cities.length === 1 ? cities[0] : (cities.find((name) => samePlace(name, typed)) ?? '');

type CitySelectProps = { cities: string[]; city: string; onChange: (city: string) => void; errors?: string[] };

function CitySelect({ cities, city, onChange, errors }: CitySelectProps) {
  // Après un envoi, React remet la liste sur le premier choix : on remet la bonne ville.
  const select = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => {
    if (select.current) select.current.value = city;
  });

  return (
    <div>
      <label htmlFor="city" className="label">
        Ville
      </label>
      <input type="hidden" name="city" value={city} />
      <select
        ref={select}
        id="city"
        className="input"
        required
        value={city}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={errors ? true : undefined}
        aria-describedby={errors ? 'city-erreur' : undefined}
      >
        {cities.length > 1 && <option value="">Choisissez votre ville</option>}
        {cities.map((name) => (
          <option key={name} value={name}>
            {name}
          </option>
        ))}
      </select>
      <FieldErrors id="city-erreur" errors={errors} />
    </div>
  );
}
