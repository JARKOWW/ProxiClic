'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { samePlace } from '@/lib/text';
import { Field, FieldErrors } from './ui';

type Props = {
  postalCode?: string;
  city?: string;
  /** Villes du code postal déjà enregistré (profil) : évite un aller-retour à l'ouverture de la page. */
  cities?: string[];
  errors: Record<string, string[] | undefined>;
};

/** Ville à présélectionner : la seule possible, sinon celle déjà saisie si elle est dans la liste. */
const pickCity = (cities: string[], typed: string) =>
  cities.length === 1 ? cities[0] : (cities.find((name) => samePlace(name, typed)) ?? '');

/**
 * Code postal, puis ville choisie dans la liste officielle : tout le monde écrit donc sa ville de la même façon,
 * et les aidants voient bien toutes les demandes de leur commune.
 * Sans JavaScript ou sans réseau, la ville reste un champ libre, vérifié à l'envoi (lib/communes.ts).
 */
export function LocationFields({ postalCode: savedPostalCode = '', city: savedCity = '', cities: savedCities, errors }: Props) {
  const [postalCode, setPostalCode] = useState(savedPostalCode);
  const [found, setFound] = useState(savedCities ? { postalCode: savedPostalCode, cities: savedCities } : null);
  const [city, setCity] = useState(savedCities ? pickCity(savedCities, savedCity) : savedCity);

  const cities = found?.postalCode === postalCode ? found.cities : null;
  const complete = /^\d{5}$/.test(postalCode);

  useEffect(() => {
    if (!complete || cities) return;
    const controller = new AbortController();
    fetch(`/api/communes?cp=${postalCode}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((data: { cities: string[] }) => {
        setFound({ postalCode, cities: data.cities });
        setCity((typed) => pickCity(data.cities, typed));
      })
      .catch(() => {}); // Le champ libre reste affiché.
    return () => controller.abort();
  }, [postalCode, complete, cities]);

  // Après l'envoi d'un formulaire, React remet les listes sur leur premier choix : on réaffiche la ville choisie.
  const select = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => {
    if (select.current) select.current.value = city;
  });

  const unknown = cities?.length === 0;
  const several = !!cities && cities.length > 1;
  const cityErrors = cities && cities.length > 0 && city ? undefined : errors.city;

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
        errors={
          unknown
            ? ['Ce code postal n’existe pas. À Paris, Lyon et Marseille, il se termine par l’arrondissement, par exemple 69003.']
            : complete && cities
              ? undefined
              : errors.postalCode
        }
      />
      {cities && cities.length > 0 ? (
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
            onChange={(event) => setCity(event.target.value)}
            aria-invalid={cityErrors ? true : undefined}
            aria-describedby={cityErrors ? 'city-erreur' : undefined}
          >
            {several && <option value="">Choisissez votre ville</option>}
            {cities.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <FieldErrors id="city-erreur" errors={cityErrors} />
        </div>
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
      <p role="status" className="sr-only">
        {cities?.length === 1 && `Ville : ${cities[0]}`}
        {several && `${cities.length} villes ont ce code postal. Choisissez la vôtre dans la liste.`}
      </p>
    </div>
  );
}
