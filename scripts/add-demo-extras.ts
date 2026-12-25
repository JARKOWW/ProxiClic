// npm run db:demo-extras : complète les avis de démonstration déjà en base (compliments, réponses, photos).
// N'efface rien. Peut être relancé : ce qui est déjà rempli n'est pas touché.
import './load-env';
import { eq } from 'drizzle-orm';
import { db } from '../src/db';
import { requests, reviews } from '../src/db/schema';
import { insertPhotos, replyDate } from './demo/insert';
import { REVIEW_EXTRAS } from './demo/review-extras';
import { run } from './run';

run(async () => {
  let updated = 0;
  let photos = 0;

  for (const [title, extras] of Object.entries(REVIEW_EXTRAS)) {
    for (const review of await reviewsOf(title)) {
      // 1. Compliments et réponse
      const tags = review.tags ? undefined : extras.tags;
      const reply = review.reply ? undefined : extras.reply;
      if (tags || reply) {
        await db
          .update(reviews)
          .set({ tags, reply, repliedAt: reply ? replyDate(review.createdAt) : undefined })
          .where(eq(reviews.id, review.id));
        updated += 1;
      }
      // 2. Photos
      if (review.photos.length === 0 && extras.photos) {
        await insertPhotos(review.id, extras.photos, review.createdAt);
        photos += extras.photos.length;
      }
    }
  }
  console.log(`✔ Avis de démonstration complétés : ${updated} avis mis à jour, ${photos} photos ajoutées.`);
});

/** Avis laissés sur la demande qui porte ce titre. */
async function reviewsOf(title: string) {
  const request = await db.query.requests.findFirst({
    where: eq(requests.title, title),
    with: { bookings: { columns: { id: true } } },
  });
  const found = await Promise.all(
    (request?.bookings ?? []).map((booking) =>
      db.query.reviews.findFirst({
        where: eq(reviews.bookingId, booking.id),
        with: { photos: { columns: { id: true } } },
      }),
    ),
  );
  return found.filter((review) => review !== undefined);
}
