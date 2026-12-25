// npm run db:reset : supprime le fichier de la base locale. Refuse une base en ligne.
import './load-env';
import { rmSync } from 'node:fs';

const url = process.env.DATABASE_URL!;
if (!url.startsWith('file:')) {
  console.error('✖ db:reset ne fonctionne que pour une base locale (DATABASE_URL en file:...).');
  process.exit(1);
}

// La base, et les fichiers temporaires de SQLite.
const path = url.slice('file:'.length);
for (const suffix of ['', '-wal', '-shm', '-journal']) rmSync(path + suffix, { force: true });
console.log(`✔ Base supprimée : ${path}`);
