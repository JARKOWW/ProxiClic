import Link from 'next/link';
import { cancelBooking, completeBooking, declineBooking } from '@/actions/bookings';
import { PhotoGallery } from '@/components/reviews/PhotoGallery';
import { ReplyForm } from '@/components/reviews/ReplyForm';
import { ReviewForm } from '@/components/reviews/ReviewForm';
import { ReviewReply } from '@/components/reviews/ReviewReply';
import { ReviewTags } from '@/components/reviews/ReviewTags';
import { Stars } from '@/components/reviews/Stars';
import { BookingStatusBadge, CategoryBadge } from '@/components/ui/badges';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { helperSeesAddress, placeOf } from '@/lib/address';
import type { SessionUser } from '@/lib/auth';
import type { BookingDetails } from '@/lib/bookings';
import { displayName, formatDateTime, formatDuration, telHref } from '@/lib/format';
import { AcceptBooking } from './AcceptBooking';
import { MyAddress } from './MyAddress';

type Props = { booking: BookingDetails; user: SessionUser };

/** Carte d'un rendez-vous (page /rendez-vous). Change selon le rôle et le statut. */
export function BookingCard({ booking, user }: Props) {
  const isHelper = user.role === 'helper';
  // L'autre personne : le demandeur pour l'aidant, l'aidant pour le demandeur.
  const other = isHelper ? booking.request.client : booking.helper;

  return (
    <li className="card">
      {/* Statut, date, demande */}
      <div className="flex flex-wrap items-center gap-2">
        <BookingStatusBadge status={booking.status} />
        <CategoryBadge category={booking.request.category} />
      </div>
      <p className="mt-3 text-2xl font-bold capitalize">{formatDateTime(booking.scheduledAt)}</p>
      <p className="text-ink-soft">Durée estimée : {formatDuration(booking.durationMin)}</p>
      <h3 className="mt-3 text-lg">
        <Link href={`/demandes/${booking.requestId}`} className="link">
          {booking.request.title}
        </Link>
      </h3>

      {/* Avec qui, où */}
      <p className="mt-1">
        {isHelper ? (
          <>
            Chez <strong>{displayName(other)}</strong>
          </>
        ) : (
          <>
            Avec{' '}
            <Link href={`/aidants/${other.id}`} className="link">
              {displayName(other)}
            </Link>
          </>
        )}{' '}
        · {booking.request.neighborhood}, {booking.request.city}
      </p>
      {/* Téléphone : seulement si le rendez-vous est confirmé. */}
      {booking.status === 'confirmed' && other.phone && (
        <p className="mt-1">
          Téléphone :{' '}
          <a href={telHref(other.phone)} className="link">
            {other.phone}
          </a>
        </p>
      )}
      {isHelper && helperSeesAddress(booking) && <ClientAddress client={other} />}

      {booking.status === 'completed' && <ReviewBlock booking={booking} isHelper={isHelper} />}

      {!isHelper && helperSeesAddress(booking) && (
        <MyAddress bookingId={booking.id} helperName={other.firstName} place={placeOf(user)} />
      )}
      <Buttons booking={booking} user={user} otherName={other.firstName} />
    </li>
  );
}

/** Adresse du demandeur, vue par l'aidant. Qui a le droit de la voir : lib/address.ts. */
function ClientAddress({ client }: { client: BookingDetails['request']['client'] }) {
  return (
    <p className="bg-brand-50 mt-4 rounded-xl p-4">
      <span aria-hidden="true">📍 </span>
      {client.address ? (
        <>
          Adresse :{' '}
          <strong className="break-words">
            {client.address}, {client.postalCode} {client.city}
          </strong>
        </>
      ) : (
        `${client.firstName} n’a pas encore indiqué son adresse.`
      )}
    </p>
  );
}

// ─── Avis (visite faite) ───

/** Avis déjà donné : on l'affiche. Sinon : le demandeur remplit, l'aidant attend. */
function ReviewBlock({ booking, isHelper }: { booking: BookingDetails; isHelper: boolean }) {
  const { review, helper } = booking;
  const { client } = booking.request;

  if (!review) {
    return isHelper ? (
      <p className="text-ink-soft mt-4">{client.firstName} n’a pas encore laissé d’avis.</p>
    ) : (
      <div className="mt-4">
        <ReviewForm bookingId={booking.id} helperName={helper.firstName} />
      </div>
    );
  }

  return (
    <div className="bg-brand-50 mt-4 rounded-xl p-4">
      <p className="flex flex-wrap items-center gap-2 font-bold">
        <Stars value={review.rating} /> {isHelper ? `Avis de ${client.firstName}` : 'Votre avis'}
      </p>
      {review.comment && <p className="mt-2 italic">« {review.comment} »</p>}
      {review.tags && (
        <div className="mt-3">
          <ReviewTags tags={review.tags} />
        </div>
      )}
      {review.photos.length > 0 && (
        <div className="mt-3">
          <PhotoGallery
            photos={review.photos}
            label={isHelper ? `Photos de l’avis de ${client.firstName}` : 'Photos de votre avis'}
          />
        </div>
      )}

      {/* Réponse de l'aidant */}
      {review.reply && (
        <ReviewReply
          title={isHelper ? 'Votre réponse' : `Réponse de ${helper.firstName}`}
          reply={review.reply}
          repliedAt={review.repliedAt}
        />
      )}
      {!review.reply && isHelper && (
        <div className="mt-4">
          <ReplyForm reviewId={review.id} authorName={client.firstName} />
        </div>
      )}
    </div>
  );
}

// ─── Boutons ───

function Buttons({ booking, user, otherName }: Props & { otherName: string }) {
  const isHelper = user.role === 'helper';
  const pending = booking.status === 'pending';
  const confirmed = booking.status === 'confirmed';
  const started = booking.scheduledAt.getTime() <= Date.now();

  return (
    <div className="mt-5 flex flex-wrap gap-3">
      {/* Demandeur : accepter ou refuser */}
      {pending && !isHelper && (
        <AcceptBooking bookingId={booking.id} helperName={otherName} place={placeOf(user)}>
          <form action={declineBooking.bind(null, booking.id)}>
            <SubmitButton className="btn btn-quiet">Refuser</SubmitButton>
          </form>
        </AcceptBooking>
      )}
      {/* L'heure est passée : visite faite */}
      {confirmed && started && (
        <form action={completeBooking.bind(null, booking.id)}>
          <SubmitButton>Marquer comme effectué</SubmitButton>
        </form>
      )}
      {booking.conversationId && (
        <Link href={`/messages/${booking.conversationId}`} className="btn btn-secondary">
          <span aria-hidden="true">💬</span> Écrire à {otherName}
        </Link>
      )}
      {/* Aidant : retirer sa proposition. Les deux : annuler un rendez-vous confirmé. */}
      {(confirmed || (pending && isHelper)) && (
        <form action={cancelBooking.bind(null, booking.id)}>
          <SubmitButton
            className="btn btn-quiet"
            confirm={
              pending
                ? 'Voulez-vous vraiment retirer votre proposition ?'
                : 'Voulez-vous vraiment annuler ce rendez-vous ?'
            }
          >
            {pending ? 'Retirer ma proposition' : 'Annuler le rendez-vous'}
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
