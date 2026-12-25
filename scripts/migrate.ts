// npm run db:migrate : met la base à jour (fichiers SQL du dossier drizzle/), puis complète les villes.
// Lancé aussi à chaque mise en ligne. Déjà à jour → ne fait rien.
import './load-env';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { fillCityCodes } from './fill-city-codes';

async function main() {
  // Import ici, pas en haut : une adresse de base fausse tombe alors dans explain() plus bas.
  const { db, client } = await import('../src/db');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('✔ Migrations appliquées.');
  await fillCityCodes(db);
  client.close();
}

/** Affiche la vraie raison, la base visée (sans son jeton) et si un jeton est fourni. */
function explain(error: unknown) {
  const cause = ((error as Error)?.cause ?? error) as { code?: string; message?: string };
  const url = (process.env.DATABASE_URL ?? '').trim();
  const shownUrl = url.replace(/authToken=[^&]+/, 'authToken=***').slice(0, 120) || '(DATABASE_URL vide)';
  const hasToken = /authToken=./.test(url) || !!process.env.DATABASE_AUTH_TOKEN;

  console.error('✖ Échec des migrations :', cause?.code ?? '', cause?.message ?? cause);
  console.error(`  Base visée : ${shownUrl}`);
  console.error(`  Jeton fourni : ${hasToken ? 'oui' : 'non'}`);
}

main().catch((error) => {
  explain(error);
  process.exit(1);
});
