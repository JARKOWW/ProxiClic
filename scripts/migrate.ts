import './load-env';
import { migrate } from 'drizzle-orm/libsql/migrator';

async function main() {
  const { db, client } = await import('../src/db');
  await migrate(db, { migrationsFolder: './drizzle' });
  client.close();
  console.log('✔ Migrations appliquées.');
}

main().catch((error) => {
  // La vraie raison est dans error.cause (erreur de connexion à la base) : on l'affiche en premier.
  const cause = error?.cause ?? error;
  console.error('✖ Échec des migrations :', cause?.code ?? '', cause?.message ?? cause);
  const url = (process.env.DATABASE_URL ?? '').trim();
  console.error(
    `  Base visée : ${url.replace(/authToken=[^&]+/, 'authToken=***').slice(0, 120) || '(DATABASE_URL vide)'}` +
      `\n  Jeton fourni : ${/authToken=./.test(url) || process.env.DATABASE_AUTH_TOKEN ? 'oui' : 'non'}`,
  );
  process.exit(1);
});
