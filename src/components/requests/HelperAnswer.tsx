import Link from 'next/link';
import { startConversation } from '@/actions/messages';
import { BookingModal } from '@/components/bookings/BookingModal';
import { Notice } from '@/components/ui/Notice';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { Booking, Request } from '@/db/schema';
import { formatDateTime, formatDuration } from '@/lib/format';

type Props = {
  request: Request;
  clientName: string;
  /** Rendez-vous en cours de cet aidant sur cette demande. */
  myBooking?: Booking;
  /** Sa conversation avec le demandeur. */
  conversationId?: number;
};

/** Bas de la page d'une demande, vu par l'aidant : proposer un rendez-vous, écrire, ou suivre sa proposition. */
export function HelperAnswer({ request, clientName, myBooking, conversationId }: Props) {
  return (
    <section className="mt-6" aria-labelledby="repondre">
      <h2 id="repondre" className="sr-only">
        Répondre à cette demande
      </h2>
      {myBooking ? (
        <MyProposal booking={myBooking} conversationId={conversationId} />
      ) : request.status === 'open' ? (
        <OfferHelp request={request} clientName={clientName} />
      ) : (
        <Notice tone="info">Cette demande n’est plus ouverte aux propositions.</Notice>
      )}
    </section>
  );
}

/** Déjà proposé : rappel du rendez-vous. */
function MyProposal({ booking, conversationId }: { booking: Booking; conversationId?: number }) {
  const confirmed = booking.status === 'confirmed';
  return (
    <div className="card space-y-4">
      <Notice tone="info">
        {confirmed ? 'Rendez-vous confirmé' : 'Vous avez proposé un rendez-vous'} :{' '}
        {formatDateTime(booking.scheduledAt)} ({formatDuration(booking.durationMin)}).
      </Notice>
      <div className="flex flex-wrap gap-3">
        {conversationId && (
          <Link href={`/messages/${conversationId}`} className="btn btn-primary">
            Ouvrir la conversation
          </Link>
        )}
        <Link href="/rendez-vous" className="btn btn-secondary">
          {confirmed ? 'Voir l’adresse et mes rendez-vous' : 'Voir mes rendez-vous'}
        </Link>
      </div>
    </div>
  );
}

/** Pas encore proposé : les deux boutons. */
function OfferHelp({ request, clientName }: { request: Request; clientName: string }) {
  return (
    <div className="card">
      <p className="text-lg">
        Vous pouvez aider {clientName} ? Proposez-lui un créneau, ou posez-lui d’abord une question.
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <BookingModal
          requestId={request.id}
          requestTitle={request.title}
          clientName={clientName}
          availability={request.availability}
        />
        <form action={startConversation.bind(null, request.id)}>
          <SubmitButton className="btn btn-secondary btn-lg w-full" pendingLabel="Ouverture…">
            <span aria-hidden="true">💬</span> Envoyer un message
          </SubmitButton>
        </form>
      </div>
    </div>
  );
}
