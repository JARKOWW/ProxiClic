import { placeKey } from './text';

/** Commune française : `code` est le code INSEE, unique, contrairement au nom (il y a plusieurs Saint-Denis). */
export type Commune = { code: string; name: string };

/**
 * Communes rangées par code postal. La liste officielle (src/data/communes.json, 1 Mo) n'est chargée qu'au
 * premier besoin et reste sur le serveur : aucun service extérieur n'est interrogé.
 */
let index: Promise<Map<string, Commune[]>> | undefined;

async function buildIndex() {
  const { default: rows } = await import('../data/communes.json');
  const byPostalCode = new Map<string, Commune[]>();
  for (const row of rows as string[]) {
    const [code, name, postalCodes] = row.split('|');
    for (const postalCode of postalCodes.split(' ')) {
      const list = byPostalCode.get(postalCode);
      if (list) list.push({ code, name });
      else byPostalCode.set(postalCode, [{ code, name }]);
    }
  }
  for (const list of byPostalCode.values()) list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  return byPostalCode;
}

export async function communesFor(postalCode: string): Promise<Commune[]> {
  index ??= buildIndex();
  return (await index).get(postalCode) ?? [];
}

/**
 * Commune correspondant au code postal et à la ville saisis, ou les erreurs à afficher sous les champs.
 * La casse, les accents et les tirets ne comptent pas : « lyon », « LYON » et « Lyon 4 » donnent Lyon.
 */
export async function findCommune(input: {
  postalCode?: string;
  city?: string;
}): Promise<{ commune: Commune } | { errors: Record<string, string[]> }> {
  const postalCode = input.postalCode?.trim() ?? '';
  // Code postal vide ou mal écrit : l'erreur est donnée par la validation du formulaire (lib/validation.ts).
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

  const typed = placeKey(input.city ?? '');
  const exact = communes.find((commune) => placeKey(commune.name) === typed);
  if (exact) return { commune: exact };

  const [only] = communes;
  if (communes.length === 1) {
    // « Lyon 4 » contient « Lyon » ; « Évry » est contenu dans « Évry-Courcouronnes » (communes fusionnées).
    const [a, b] = [` ${typed} `, ` ${placeKey(only.name)} `];
    if (!typed || a.includes(b) || b.includes(a)) return { commune: only };
    return { errors: { city: [`Le code postal ${postalCode} est celui de ${only.name}. Corrigez la ville ou le code postal.`] } };
  }
  if (!typed) return { errors: { city: ['Veuillez choisir votre ville.'] } };
  return {
    errors: {
      city: [`Cette ville n’a pas le code postal ${postalCode}. Villes possibles : ${communes.map((c) => c.name).join(', ')}.`],
    },
  };
}
