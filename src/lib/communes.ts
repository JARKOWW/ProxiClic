// Villes de France, par code postal. Liste officielle rangée dans src/data/communes.json (aucun site appelé).
import { placeKey } from './text';

/** `code` = code INSEE, unique. Le nom ne suffit pas : il y a plusieurs Saint-Denis. */
export type Commune = { code: string; name: string };

// ─── Liste ───

// 1 Mo : chargée au premier besoin, puis gardée en mémoire.
let index: Promise<Map<string, Commune[]>> | undefined;

async function buildIndex() {
  const { default: rows } = await import('../data/communes.json');
  const byPostalCode = new Map<string, Commune[]>();
  // Une ligne = « code|nom|codes postaux séparés par des espaces ».
  for (const row of rows as string[]) {
    const [code, name, postalCodes] = row.split('|');
    for (const postalCode of postalCodes.split(' ')) {
      const list = byPostalCode.get(postalCode) ?? [];
      list.push({ code, name });
      byPostalCode.set(postalCode, list);
    }
  }
  for (const list of byPostalCode.values()) list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return byPostalCode;
}

/** Villes d'un code postal, par ordre alphabétique. */
export async function communesFor(postalCode: string): Promise<Commune[]> {
  index ??= buildIndex();
  return (await index).get(postalCode) ?? [];
}

// ─── Contrôle de la saisie ───

/** La commune trouvée, ou les erreurs à afficher sous les champs. */
export type FoundCommune =
  { commune: Commune; errors?: undefined } | { commune?: undefined; errors: Record<string, string[]> };

/** Code postal + ville tapée → commune officielle. « lyon », « LYON » et « Lyon 4 » donnent Lyon. */
export async function findCommune(input: { postalCode?: string; city?: string }): Promise<FoundCommune> {
  const postalCode = input.postalCode?.trim() ?? '';
  // Mal écrit : l'erreur est déjà donnée par lib/validation.ts.
  if (!/^\d{5}$/.test(postalCode)) return { errors: {} };

  const communes = await communesFor(postalCode);
  if (communes.length === 0) {
    return {
      errors: {
        postalCode: [
          'Ce code postal n’existe pas. À Paris, Lyon et Marseille, il se termine par le numéro de l’arrondissement, par exemple 69003.',
        ],
      },
    };
  }

  // Nom exact (accents, majuscules et tirets ne comptent pas).
  const typed = placeKey(input.city ?? '');
  const exact = communes.find((commune) => placeKey(commune.name) === typed);
  if (exact) return { commune: exact };

  // Une seule ville possible : on accepte aussi « Lyon 4 » pour Lyon, ou « Évry » pour Évry-Courcouronnes.
  if (communes.length === 1) {
    const [only] = communes;
    const [a, b] = [` ${typed} `, ` ${placeKey(only.name)} `];
    if (!typed || a.includes(b) || b.includes(a)) return { commune: only };
    return {
      errors: {
        city: [`Le code postal ${postalCode} est celui de ${only.name}. Corrigez la ville ou le code postal.`],
      },
    };
  }

  // Plusieurs villes : il faut choisir.
  if (!typed) return { errors: { city: ['Veuillez choisir votre ville.'] } };
  const names = communes.map((commune) => commune.name).join(', ');
  return { errors: { city: [`Cette ville n’a pas le code postal ${postalCode}. Villes possibles : ${names}.`] } };
}
