import Link from 'next/link';
import { ReportLink } from '@/components/layout/ReportLink';
import { PhotoGallery } from '@/components/reviews/PhotoGallery';
import { ReviewTags } from '@/components/reviews/ReviewTags';
import { displayName } from '@/lib/format';
import type { latestReviews } from '@/lib/stats';

type Review = Awaited<ReturnType<typeof latestReviews>>[number];

/** Derniers avis. Caché s'il n'y en a pas. */
export function LatestReviews({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null;
  return (
    <section className="container-page py-20" aria-labelledby="avis">
      <p className="eyebrow">
        <span aria-hidden="true">💬</span> Avis
      </p>
      <h2 id="avis" className="section-title">
        Ce que disent <span className="marker">les voisins</span>
      </h2>
      {/* Obligatoire : la loi demande d'expliquer comment les avis sont contrôlés et triés. */}
      <p className="page-lead">
        Avis vérifiés : seul un demandeur dont le rendez-vous a eu lieu peut noter l’aidant, une fois par intervention.
        Tous les avis sont publiés, du plus récent au plus ancien.
      </p>
      <ul className="mt-10 gap-5 space-y-5 md:columns-2 lg:columns-3">
        {reviews.map((review, index) => (
          <ReviewCard key={review.id} review={review} featured={index === 0} />
        ))}
      </ul>
    </section>
  );
}

/** `featured` : carte rouge (le premier avis). Les autres sont blanches. */
function ReviewCard({ review, featured }: { review: Review; featured: boolean }) {
  const softText = featured ? 'text-brand-100' : 'text-ink-soft';

  return (
    <li
      className={`lift relative break-inside-avoid rounded-3xl p-6 ${
        featured ? 'bg-brand-700 shadow-pop text-white' : 'border-line shadow-soft border bg-white'
      }`}
    >
      {/* Guillemet décoratif */}
      <span
        aria-hidden="true"
        className={`font-display absolute top-2 right-5 text-8xl leading-none ${featured ? 'text-brand-600' : 'text-brand-100'}`}
      >
        ”
      </span>

      {/* Note, texte, compliments, photos */}
      <span
        className={`badge relative ${featured ? 'text-brand-900 bg-white' : 'bg-warn-bg text-warn-ink'}`}
        role="img"
        aria-label={`Note : ${review.rating} sur 5`}
      >
        {'★'.repeat(review.rating)}
        <span className="opacity-40">{'★'.repeat(5 - review.rating)}</span>
      </span>
      <blockquote className="relative mt-4 text-lg">{review.comment}</blockquote>
      {review.tags && (
        <div className="relative mt-4">
          <ReviewTags tags={review.tags} onDark={featured} />
        </div>
      )}
      {review.photos.length > 0 && (
        <div className="relative mt-4">
          <PhotoGallery photos={review.photos} label={`Photos de l’avis de ${displayName(review.author)}`} />
        </div>
      )}

      {/* Auteur et aidant */}
      <div className="mt-5 flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold ${
            featured ? 'text-brand-700 bg-white' : 'bg-brand-100 text-brand-700'
          }`}
        >
          {review.author.firstName.charAt(0)}
        </span>
        <p className="leading-snug">
          <strong>{displayName(review.author)}</strong>
          <span className={softText}> · {review.author.neighborhood}</span>
          <span className={`block text-sm ${softText}`}>
            Aidé(e) par{' '}
            <Link href={`/aidants/${review.helper.id}`} className="font-bold underline underline-offset-4">
              {displayName(review.helper)}
            </Link>
          </span>
        </p>
      </div>
      <p className="relative mt-3 text-right">
        <ReportLink subject={`Signalement de l’avis n° ${review.id}`} label="Signaler cet avis" className={softText} />
      </p>
    </li>
  );
}
