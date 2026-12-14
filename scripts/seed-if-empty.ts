import './load-env';
import { execFileSync } from 'node:child_process';

/**
 * Lancé à chaque déploiement (npm run build), juste après les migrations.
 * Si SEED_DEMO=1 et que la base ne contient encore aucun membre, il y insère les données de démonstration
 * (scripts/seed.ts). Dans tous les autres cas, il ne fait rien : une base déjà remplie n'est jamais touchée.
 * Pour une présentation sur Vercel : SEED_DEMO=1 et SEED_PASSWORD=<mot de passe des comptes de démo>.
 */
async function main() {
  if (process.env.SEED_DEMO !== '1') return;
  if (!process.env.SEED_PASSWORD?.trim()) {
    console.warn('⚠ SEED_DEMO=1 mais SEED_PASSWORD est vide : données de démonstration non insérées.');
    return;
  }

  const { count } = await import('drizzle-orm');
  const { db, client, schema } = await import('../src/db');
  const [{ n }] = await db.select({ n: count() }).from(schema.users);
  client.close();
  if (n > 0) {
    console.log(`Base déjà remplie (${n} membres) : pas de données de démonstration ajoutées.`);
    return;
  }

  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/seed.ts'], { stdio: 'inherit', env: process.env });
}

main().catch((error) => {
  console.error('✖ Échec de l’insertion des données de démonstration :', error);
  process.exit(1);
});
