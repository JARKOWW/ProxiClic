import { displayName } from '@/lib/format';
import type { SimpleSpace } from '@/lib/simple-space';
import { SimpleReviewForm } from './SimpleReviewForm';

/** Visites faites : un petit formulaire d'avis pour chacune. */
export function ReviewsToGive({ bookings }: { bookings: SimpleSpace['toReview'] }) {
  if (bookings.length === 0) return null;
  return (
    <section aria-labelledby="avis-titre">
      <h2 id="avis-titre" className="simple-label">
        Votre avis
      </h2>
      <ul className="space-y-4">
        {bookings.map((booking) => (
          <li key={booking.id} className="card">
            <p className="mb-4 text-lg">
              Comment s’est passée la visite de <strong>{displayName(booking.helper)}</strong> ?
            </p>
            <SimpleReviewForm bookingId={booking.id} helperName={booking.helper.firstName} />
          </li>
        ))}
      </ul>
    </section>
  );
}
