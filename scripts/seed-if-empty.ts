// Lancé à chaque mise en ligne (npm run build), après les migrations.
// Remplit la base avec les données de démonstration, seulement si SEED_DEMO=1 ET si elle est vide.
import './load-env';
import { db } from '../src/db';
import { users } from '../src/db/schema';
import { demoPassword, insertDemoData } from './demo/insert';
import { run } from './run';

run(async () => {
  if (process.env.SEED_DEMO !== '1') return;
  if (!process.env.SEED_PASSWORD?.trim()) {
    console.warn('⚠ SEED_DEMO=1 mais SEED_PASSWORD est vide : données de démonstration non insérées.');
    return;
  }

  const members = await db.$count(users);
  if (members > 0) {
    console.log(`Base déjà remplie (${members} membres) : pas de données de démonstration ajoutées.`);
    return;
  }
  await insertDemoData(demoPassword());
  console.log('✔ Données de démonstration insérées.');
});
