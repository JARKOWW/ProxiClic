import Link from 'next/link';
import { declineBooking } from '@/actions/bookings';
import { AcceptBooking } from '@/components/bookings/AcceptBooking';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { Place } from '@/lib/address';
import { displayName, formatDay, formatHour, formatRating, pluralize } from '@/lib/format';
import type { SimpleSpace } from '@/lib/simple-space';

type Proposal = SimpleSpace['proposals'][number];

/** Propositions des voisins : « Accepter » ou « Refuser ». `place` = adresse du demandeur. */
export function Proposals({ proposals, place }: { proposals: Proposal[]; place: Place }) {
  if (proposals.length === 0) return null;
  return (
    <section aria-labelledby="propositions-titre">
      <h2 id="propositions-titre" className="simple-label">
        {proposals.length > 1 ? 'Des voisins proposent de venir' : 'Un voisin propose de venir'}
      </h2>
      <ul className="space-y-4">
        {proposals.map((proposal) => (
          <ProposalCard key={proposal.id} proposal={proposal} place={place} />
        ))}
      </ul>
    </section>
  );
}

function ProposalCard({ proposal, place }: { proposal: Proposal; place: Place }) {
  const { helper, helperStats } = proposal;
  const completed = helperStats?.completed ?? 0;
  const average = helperStats?.average ?? null;

  return (
    <li className="card border-brand-200 border-2">
      {/* Qui, quand, pour quoi */}
      <p className="text-xl">
        <strong>{displayName(helper)}</strong> peut venir le
      </p>
      <p className="font-display text-brand-700 mt-1 text-2xl font-bold">
        {formatDay(proposal.scheduledAt)} à {formatHour(proposal.scheduledAt)}
      </p>
      <p className="text-ink-soft mt-2">Pour : {proposal.request.title}</p>

      {/* Peut-on lui faire confiance ? */}
      <p className="mt-3">
        {average !== null && (
          <>
            <span aria-hidden="true" className="text-brand-700">
              ★{' '}
            </span>
            Noté {formatRating(average)} sur 5 ·{' '}
          </>
        )}
        {completed > 0
          ? `a déjà aidé ${completed} ${pluralize(completed, 'voisin', 'voisins')}`
          : 'nouveau sur Proxi’Clic'}
        {' · '}
        <Link href={`/aidants/${proposal.helperId}`} className="link">
          Voir son profil<span className="sr-only"> ({displayName(helper)})</span>
        </Link>
      </p>
      {proposal.note && <p className="bg-brand-50 mt-4 rounded-2xl p-4 italic">« {proposal.note} »</p>}

      {/* Boutons */}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <AcceptBooking bookingId={proposal.id} helperName={helper.firstName} place={place}>
          <form action={declineBooking.bind(null, proposal.id)}>
            <SubmitButton
              className="btn btn-quiet w-full"
              confirm={`Voulez-vous vraiment refuser la proposition de ${helper.firstName} ?`}
            >
              Refuser
            </SubmitButton>
          </form>
        </AcceptBooking>
      </div>
    </li>
  );
}
