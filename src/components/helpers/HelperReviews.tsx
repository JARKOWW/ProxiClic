import Link from 'next/link';
import { ReportLink } from '@/components/layout/ReportLink';
import { PhotoGallery } from '@/components/reviews/PhotoGallery';
import { ReviewReply } from '@/components/reviews/ReviewReply';
import { ReviewTags } from '@/components/reviews/ReviewTags';
import { Stars } from '@/components/reviews/Stars';
import { CategoryBadge } from '@/components/ui/badges';
import { EmptyState } from '@/components/ui/EmptyState';
import { displayName, formatRelative } from '@/lib/format';
import type { HelperProfile } from '@/lib/stats';

type Props = { reviews: HelperProfile['reviews']; helperName: string };

/** « Tous les avis » d'un aidant. `helperName` = son prénom. */
export function HelperReviews({ reviews, helperName }: Props) {
  if (reviews.length === 0) return <NoReview helperName={helperName} />;
  return (
    <section className="mt-8" aria-labelledby="avis">
      <h2 id="avis" className="text-2xl">
        Tous les avis ({reviews.length})
      </h2>
      {/* Obligatoire : la loi demande d'expliquer comment les avis sont contrôlés et triés. */}
      <p className="text-ink-soft mt-1">
        Avis vérifiés : laissés uniquement après une intervention effectuée. Du plus récent au plus ancien.{' '}
        <Link href="/cgu#avis" className="link">
          Comment fonctionnent les avis
        </Link>
      </p>
      <ul className="mt-4 space-y-4">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} helperName={helperName} />
        ))}
      </ul>
    </section>
  );
}

function NoReview({ helperName }: { helperName: string }) {
  return (
    <section className="mt-8" aria-labelledby="avis">
      <h2 id="avis" className="text-2xl">
        Avis
      </h2>
      <div className="mt-4">
        <EmptyState title="Pas encore d’avis">
          <p>
            Les avis apparaissent ici après chaque intervention effectuée. {helperName} débute peut-être sur Proxi’Clic
            !
          </p>
        </EmptyState>
      </div>
    </section>
  );
}

function ReviewCard({ review, helperName }: { review: Props['reviews'][number]; helperName: string }) {
  const author = displayName(review.author);

  return (
    <li className="card">
      {/* Note, auteur, demande */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stars value={review.rating} />
        <CategoryBadge category={review.booking.request.category} />
      </div>
      <p className="mt-3">
        <strong>{author}</strong>
        <span className="text-ink-soft">
          {' '}
          · {review.author.neighborhood} · {formatRelative(review.createdAt)}
        </span>
      </p>
      <p className="text-ink-soft text-sm">Pour : {review.booking.request.title}</p>

      {/* Texte, compliments, photos, réponse */}
      {review.comment && <blockquote className="mt-3 text-lg">« {review.comment} »</blockquote>}
      {review.tags && (
        <div className="mt-3">
          <ReviewTags tags={review.tags} />
        </div>
      )}
      {review.photos.length > 0 && (
        <div className="mt-4">
          <PhotoGallery photos={review.photos} label={`Photos de l’avis de ${author}`} />
        </div>
      )}
      {review.reply && (
        <ReviewReply title={`Réponse de ${helperName}`} reply={review.reply} repliedAt={review.repliedAt} />
      )}
      <p className="mt-3 text-right">
        <ReportLink
          subject={`Signalement de l’avis n° ${review.id}`}
          label="Signaler cet avis"
          className="text-ink-soft"
        />
      </p>
    </li>
  );
}
