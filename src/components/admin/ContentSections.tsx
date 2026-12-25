import { adminCancelRequest, deleteReview } from '@/actions/admin';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { latestReviewsForAdmin, openRequestsForAdmin } from '@/lib/admin';
import { formatDate, formatRelative } from '@/lib/format';

/** Derniers avis, avec un bouton « Retirer ». */
export function ReviewsSection({ reviews }: { reviews: Awaited<ReturnType<typeof latestReviewsForAdmin>> }) {
  return (
    <section aria-labelledby="avis-admin" className="mt-14">
      <h2 id="avis-admin" className="text-3xl">
        Derniers avis
      </h2>
      <ul className="mt-4 space-y-3">
        {reviews.map((review) => (
          <li key={review.id} className="card flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
            <div className="min-w-0 flex-1">
              <p className="font-bold">
                {'★'.repeat(review.rating)} · {review.author.firstName} {review.author.lastName} →{' '}
                {review.helper.firstName} {review.helper.lastName}
              </p>
              {review.comment && <p className="mt-1">{review.comment}</p>}
              {review.reply && <p className="text-ink-soft mt-1 text-sm">Réponse : {review.reply}</p>}
              <p className="text-ink-soft mt-1 text-sm">
                N° {review.id} · {formatDate(review.createdAt)}
                {review.photos.length > 0 && ` · ${review.photos.length} photo(s)`}
              </p>
            </div>
            <form action={deleteReview.bind(null, review.id)}>
              <SubmitButton
                className="btn btn-quiet min-h-10 py-1.5 text-sm"
                confirm="Retirer cet avis et ses photos ?"
              >
                Retirer
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Demandes ouvertes, avec un bouton « Retirer ». */
export function RequestsSection({ requests }: { requests: Awaited<ReturnType<typeof openRequestsForAdmin>> }) {
  return (
    <section aria-labelledby="demandes-admin" className="mt-14">
      <h2 id="demandes-admin" className="text-3xl">
        Demandes ouvertes
      </h2>
      <ul className="mt-4 space-y-3">
        {requests.map((request) => (
          <li key={request.id} className="card flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{request.title}</p>
              <p className="mt-1 line-clamp-3">{request.description}</p>
              <p className="text-ink-soft mt-1 text-sm">
                N° {request.id} · {request.client.firstName} {request.client.lastName} ({request.client.email}) ·{' '}
                {request.neighborhood}, {request.city} · {formatRelative(request.createdAt)}
              </p>
            </div>
            <form action={adminCancelRequest.bind(null, request.id)}>
              <SubmitButton className="btn btn-quiet min-h-10 py-1.5 text-sm" confirm="Retirer cette demande ?">
                Retirer
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
