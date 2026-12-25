// npm run db:seed : remet la base à zéro et la remplit avec les données de démonstration.
// Refusé dès qu'un vrai membre est inscrit.
import './load-env';
import { db } from '../src/db';
import { bookings, messages, requests, reviewPhotos, reviews, users } from '../src/db/schema';
import { demoPassword, insertDemoData } from './demo/insert';
import { run } from './run';

run(async () => {
  const password = demoPassword();
  await insertDemoData(password);

  console.log('✔ Données de démonstration insérées :');
  console.log(`  ${await db.$count(users)} membres, ${await db.$count(requests)} demandes`);
  console.log(`  ${await db.$count(bookings)} rendez-vous, ${await db.$count(messages)} messages`);
  console.log(`  ${await db.$count(reviews)} avis, ${await db.$count(reviewPhotos)} photos`);
  console.log('\nComptes de démonstration (mot de passe : %s)', password);
  console.log('  Demandeuse : monique.durand@example.fr');
  console.log('  Aidant     : lucas.martin@example.fr');
});
