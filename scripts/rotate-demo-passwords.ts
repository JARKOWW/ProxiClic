// npm run db:rotate-demo : change le mot de passe des comptes fictifs (@example.fr) et les déconnecte.
// Nouveau mot de passe : SEED_PASSWORD, sinon tiré au hasard. Affiché une seule fois.
import './load-env';
import { like, sql } from 'drizzle-orm';
import { db } from '../src/db';
import { users } from '../src/db/schema';
import { hashPassword } from '../src/lib/password';
import { DEMO_EMAILS, demoPassword } from './demo/insert';
import { run } from './run';

run(async () => {
  const password = demoPassword();
  const updated = await db
    .update(users)
    .set({ passwordHash: await hashPassword(password), sessionVersion: sql`${users.sessionVersion} + 1` })
    .where(like(users.email, DEMO_EMAILS))
    .returning({ id: users.id });

  console.log(`✔ ${updated.length} compte(s) de démonstration mis à jour.`);
  if (updated.length) console.log(`Nouveau mot de passe : ${password}`);
});
