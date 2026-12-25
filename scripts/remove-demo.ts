// npm run db:remove-demo : supprime tous les comptes fictifs (@example.fr) et ce qu'ils ont écrit.
// À lancer avant l'ouverture au public. Les vrais membres ne sont pas touchés.
import './load-env';
import { like } from 'drizzle-orm';
import { db } from '../src/db';
import { users } from '../src/db/schema';
import { deleteAccountData } from '../src/lib/account';
import { DEMO_EMAILS } from './demo/insert';
import { run } from './run';

run(async () => {
  const demo = await db.select({ id: users.id, email: users.email }).from(users).where(like(users.email, DEMO_EMAILS));
  for (const user of demo) await deleteAccountData(user.id, user.email);
  console.log(`✔ ${demo.length} compte(s) de démonstration supprimé(s), avec toutes leurs données.`);
});
