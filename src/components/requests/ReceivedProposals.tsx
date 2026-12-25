import Link from 'next/link';
import { cancelBooking, declineBooking } from '@/actions/bookings';
import { AcceptBooking } from '@/components/bookings/AcceptBooking';
import { Stars } from '@/components/reviews/Stars';
import { BookingStatusBadge, GradeBadge } from '@/components/ui/badges';
import { EmptyState } from '@/components/ui/EmptyState';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { Booking, User } from '@/db/schema';
import type { Place } from '@/lib/address';
import { displayName, formatDateTime, formatDuration, formatRating } from '@/lib/format';
import { gradeFor } from '@/lib/grades';
import { NO_STATS, type HelperStats } from '@/lib/stats';

type Proposal = Booking & { helper: User };

type Props = {
  proposals: Proposal[];
  /** Demande encore ouverte ? Sinon on ne peut plus accepter. */
  requestOpen: boolean;
  /** Adresse du demandeur, déjà remplie quand il accepte. */
  place: Place;
  /** Note et visites, par numéro d'aidant. */
  stats: Map<number, HelperStats>;
  /** Numéro de conversation, par numéro d'aidant. */
  conversations: Map<number, number>;
};

/** Bas de la page d'une demande, vu par le demandeur : les aidants qui proposent de venir. */
export function ReceivedProposals({ proposals, requestOpen, place, stats, conversations }: Props) {
  return (
    <section className="mt-8" aria-labelledby="propositions">
      <h2 id="propositions" className="text-2xl">
        Propositions reçues
      </h2>
      {proposals.length === 0 ? (
        <div className="mt-4">
          <EmptyState title="Pas encore de proposition">
            <p>Dès qu’un aidant vous proposera un rendez-vous, il apparaîtra ici.</p>
          </EmptyState>
        </div>
      ) : (
        <ul className="mt-4 space-y-4">
          {proposals.map((proposal) => (
            <ProposalCard
              key={proposal.id}
              proposal={proposal}
              requestOpen={requestOpen}
              place={place}
              helperStats={stats.get(proposal.helperId) ?? NO_STATS}
              conversationId={conversations.get(proposal.helperId)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

type CardProps = {
  proposal: Proposal;
  requestOpen: boolean;
  place: Place;
  helperStats: HelperStats;
  conversationId?: number;
};

function ProposalCard({ proposal, requestOpen, place, helperStats, conversationId }: CardProps) {
  const { helper } = proposal;

  return (
    <li className="card">
      {/* L'aidant */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl">{displayName(helper)}</h3>
        <BookingStatusBadge status={proposal.status} />
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
        <GradeBadge grade={gradeFor(helperStats.completed)} />
        {helperStats.average !== null ? (
          <span className="flex items-center gap-2">
            <Stars value={helperStats.average} />
            <strong>{formatRating(helperStats.average)}</strong>
            <span className="text-ink-soft">({helperStats.reviewCount} avis)</span>
          </span>
        ) : (
          <span className="text-ink-soft">Pas encore d’avis</span>
        )}
      </p>
      <p className="text-ink-soft mt-2">
        {helper.neighborhood}, {helper.city}
        {helper.skills && ` · ${helper.skills}`}
      </p>
      {helper.bio && <p className="mt-3">{helper.bio}</p>}
      <p className="mt-3">
        <Link href={`/aidants/${proposal.helperId}`} className="link">
          Voir le profil et les avis<span className="sr-only"> de {displayName(helper)}</span>
        </Link>
      </p>

      {/* Le créneau */}
      <p className="bg-brand-50 mt-4 rounded-xl p-4 text-lg">
        <span aria-hidden="true">📅 </span>
        <strong className="capitalize">{formatDateTime(proposal.scheduledAt)}</strong> ·{' '}
        {formatDuration(proposal.durationMin)}
      </p>
      {proposal.note && <p className="mt-3 whitespace-pre-wrap italic">« {proposal.note} »</p>}

      {/* Boutons */}
      <div className="mt-5 flex flex-wrap gap-3">
        {proposal.status === 'pending' && requestOpen && (
          <AcceptBooking
            bookingId={proposal.id}
            helperName={helper.firstName}
            place={place}
            label="Accepter ce rendez-vous"
          >
            <form action={declineBooking.bind(null, proposal.id)}>
              <SubmitButton className="btn btn-quiet">Refuser</SubmitButton>
            </form>
          </AcceptBooking>
        )}
        {proposal.status === 'confirmed' && (
          <form action={cancelBooking.bind(null, proposal.id)}>
            <SubmitButton className="btn btn-quiet" confirm="Voulez-vous vraiment annuler ce rendez-vous ?">
              Annuler le rendez-vous
            </SubmitButton>
          </form>
        )}
        {conversationId && (
          <Link href={`/messages/${conversationId}`} className="btn btn-secondary">
            <span aria-hidden="true">💬</span> Écrire à {helper.firstName}
          </Link>
        )}
      </div>
    </li>
  );
}
