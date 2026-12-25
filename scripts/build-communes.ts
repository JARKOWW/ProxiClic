import { readFileSync, writeFileSync } from 'node:fs';

/**
 * Régénère src/data/communes.json (code INSEE, nom et codes postaux des communes de France) à partir du
 * jeu de données officiel publié par Etalab. À relancer une fois par an, quand des communes fusionnent :
 *
 *   npm pack @etalab/decoupage-administratif && tar xzf etalab-decoupage-administratif-*.tgz
 *   npx tsx scripts/build-communes.ts package/data/communes.json
 */
type Row = { code: string; nom: string; type: string; codesPostaux?: string[] };

const source = process.argv[2];
if (!source) {
  console.error('Usage : npx tsx scripts/build-communes.ts <chemin de communes.json>');
  process.exit(1);
}

const rows = (JSON.parse(readFileSync(source, 'utf8')) as Row[])
  .filter((row) => row.type === 'commune-actuelle' && row.codesPostaux?.length)
  .map((row) => `${row.code}|${row.nom}|${row.codesPostaux!.join(' ')}`)
  .sort();

// Une commune par ligne : les mises à jour restent lisibles dans l'historique du dépôt.
writeFileSync('src/data/communes.json', `[\n${rows.map((row) => JSON.stringify(row)).join(',\n')}\n]\n`);
console.log(`✔ ${rows.length} communes écrites dans src/data/communes.json.`);
