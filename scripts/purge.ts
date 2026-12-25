// npm run db:purge : efface les données trop vieilles (règles dans src/lib/purge.ts).
import './load-env';
import { runPurge } from '../src/lib/purge';
import { run } from './run';

run(async () => {
  const { accounts, requests } = await runPurge();
  console.log(`✔ Purge terminée : ${accounts} compte(s) et ${requests} demande(s) annulée(s) supprimés.`);
});
