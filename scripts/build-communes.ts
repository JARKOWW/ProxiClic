// Refait la liste des communes (src/data/communes.json) depuis les données officielles d'Etalab.
// À lancer une fois par an (des communes fusionnent) :
//   npm pack @etalab/decoupage-administratif && tar xzf etalab-decoupage-administratif-*.tgz
//   npx tsx scripts/build-communes.ts package/data/communes.json
import { readFileSync, writeFileSync } from 'node:fs';

type Row = { code: string; nom: string; type: string; codesPostaux?: string[] };

const source = process.argv[2];
if (!source) {
  console.error('Usage : npx tsx scripts/build-communes.ts <chemin de communes.json>');
  process.exit(1);
}

// Une ligne = « code|nom|codes postaux ».
const lines = (JSON.parse(readFileSync(source, 'utf8')) as Row[])
  .filter((row) => row.type === 'commune-actuelle' && row.codesPostaux?.length)
  .map((row) => `${row.code}|${row.nom}|${row.codesPostaux!.join(' ')}`)
  .sort();

// Une commune par ligne : on voit bien ce qui change dans Git.
writeFileSync('src/data/communes.json', `[\n${lines.map((line) => JSON.stringify(line)).join(',\n')}\n]\n`);
console.log(`✔ ${lines.length} communes écrites dans src/data/communes.json.`);
