import './load-env';

/**
 * Retire les données de démonstration avant l'ouverture au public : tous les comptes en @example.fr
 * sont supprimés, avec leurs demandes, rendez-vous, messages et avis. Les vrais membres ne sont pas touchés.
 * Le bandeau « Site de démonstration » disparaît ensuite tout seul.
 *
 * Usage : DATABASE_URL=… npm run db:remove-demo
 */
async function main() {
  const { like } = await import('drizzle-orm');
  const { db, client, schema } = await import('../src/db');
  const { deleteAccountData } = await import('../src/lib/account');

  const demo = await db
    .select({ id: schema.users.id, email: schema.users.email })
    .from(schema.users)
    .where(like(schema.users.email, '%@example.fr'));
  for (const user of demo) await deleteAccountData(user.id, user.email);

  client.close();
  console.log(`✔ ${demo.length} compte(s) de démonstration supprimé(s), avec toutes leurs données.`);
}

main().catch((error) => {
  console.error('✖ Échec :', error);
  process.exit(1);
});
