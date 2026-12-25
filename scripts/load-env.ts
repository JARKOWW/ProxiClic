// Lit le fichier .env. À importer EN PREMIER dans chaque script : la base s'ouvre avec ces valeurs.
import { mkdirSync } from 'node:fs';

try {
  process.loadEnvFile();
} catch {
  // Pas de .env (ex. sur Vercel) : les variables sont déjà là.
}

process.env.DATABASE_URL ??= 'file:./data/proxitech.db';
mkdirSync('data', { recursive: true });
