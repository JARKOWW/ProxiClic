import type { Metadata } from 'next';
import Link from 'next/link';
import { BookingCard } from '@/components/bookings/BookingCard';
import { Flash } from '@/components/layout/Flash';
import { EmptyState } from '@/components/ui/EmptyState';
import { requireUser } from '@/lib/auth';
import { listBookings } from '@/lib/bookings';
import { ACTIVE_BOOKING_STATUSES } from '@/lib/constants';

export const metadata: Metadata = { title: 'Mes rendez-vous' };

/** Rendez-vous à venir, puis historique. Même page pour l'aidant et le demandeur. */
export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const user = await requireUser();
  const { ok } = await searchParams;
  const isHelper = user.role === 'helper';

  const bookings = await listBookings(user);
  const upcoming = bookings.filter((booking) => ACTIVE_BOOKING_STATUSES.includes(booking.status));
  const past = bookings.filter((booking) => !upcoming.includes(booking)).reverse();

  return (
    <>
      <Flash code={ok} />
      <h1 className="page-title">Mes rendez-vous</h1>
      <p className="page-lead">
        {isHelper
          ? 'Vos propositions en attente et vos interventions prévues chez vos voisins.'
          : 'Les créneaux proposés par vos voisins et vos rendez-vous confirmés.'}
      </p>

      <section className="mt-8" aria-labelledby="a-venir">
        <h2 id="a-venir" className="text-2xl">
          À venir
        </h2>
        {upcoming.length === 0 ? (
          <div className="mt-4">
            <NothingUpcoming isHelper={isHelper} />
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {upcoming.map((booking) => (
              <BookingCard key={booking.id} booking={booking} user={user} />
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-10" aria-labelledby="historique">
          <h2 id="historique" className="text-2xl">
            Historique
          </h2>
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {past.map((booking) => (
              <BookingCard key={booking.id} booking={booking} user={user} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function NothingUpcoming({ isHelper }: { isHelper: boolean }) {
  return (
    <EmptyState title="Aucun rendez-vous à venir">
      <p>
        {isHelper
          ? 'Consultez les demandes de votre quartier pour proposer votre aide.'
          : 'Publiez une demande pour recevoir des propositions de vos voisins.'}
      </p>
      <Link href={isHelper ? '/demandes' : '/demandes/nouvelle'} className="btn btn-primary mt-5">
        {isHelper ? 'Voir les demandes' : 'Demander de l’aide'}
      </Link>
    </EmptyState>
  );
}
