import './load-env';

/** Purge des données arrivées au bout de leur durée de conservation (voir src/lib/purge.ts). */
async function main() {
  const { client } = await import('../src/db');
  const { runPurge } = await import('../src/lib/purge');
  const result = await runPurge();
  client.close();
  console.log(`✔ Purge terminée : ${result.accounts} compte(s) et ${result.requests} demande(s) annulée(s) supprimés.`);
}

main().catch((error) => {
  console.error('✖ Échec de la purge :', error);
  process.exit(1);
});
