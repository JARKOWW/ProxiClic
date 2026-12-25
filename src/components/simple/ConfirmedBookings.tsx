import { cancelBooking, completeBooking } from '@/actions/bookings';
import { MyAddress } from '@/components/bookings/MyAddress';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { helperSeesAddress, type Place } from '@/lib/address';
import { displayName, formatDay, formatDuration, formatHour, telHref } from '@/lib/format';
import type { SimpleSpace } from '@/lib/simple-space';

type Booking = SimpleSpace['confirmed'][number];

/** Grands cadres rouges : les rendez-vous confirmés. `place` = adresse du demandeur. */
export function ConfirmedBookings({ bookings, place }: { bookings: Booking[]; place: Place }) {
  if (bookings.length === 0) return null;
  return (
    <section aria-labelledby="rdv-titre">
      <h2 id="rdv-titre" className="simple-label">
        {bookings.length > 1 ? 'Vos rendez-vous' : 'Votre rendez-vous'}
      </h2>
      <ul className="space-y-4">
        {bookings.map((booking) => (
          <BookingCard key={booking.id} booking={booking} place={place} />
        ))}
      </ul>
    </section>
  );
}

function BookingCard({ booking, place }: { booking: Booking; place: Place }) {
  const { helper } = booking;
  const started = booking.scheduledAt.getTime() <= Date.now();

  return (
    <li className="bg-brand-700 shadow-pop rounded-3xl p-6 text-white">
      {/* Quand et qui */}
      <p className="font-display text-3xl font-bold">{formatDay(booking.scheduledAt)}</p>
      <p className="mt-1 text-xl">
        à {formatHour(booking.scheduledAt)} · {formatDuration(booking.durationMin)}
      </p>
      <p className="text-brand-100 mt-4">
        <strong className="text-white">{displayName(helper)}</strong> vient chez vous
        <span className="block">{booking.request.title}</span>
      </p>

      {/* Appeler, visite faite */}
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {helper.phone && (
          <a href={telHref(helper.phone)} className="btn text-brand-800 hover:bg-brand-50 flex-1 bg-white">
            <span aria-hidden="true">📞</span> Appeler {helper.firstName}
            <span className="sr-only"> au {helper.phone}</span>
          </a>
        )}
        {started && (
          <form action={completeBooking.bind(null, booking.id)} className="flex-1">
            <SubmitButton className="btn hover:bg-brand-800 w-full border-white text-white">
              La visite est faite
            </SubmitButton>
          </form>
        )}
      </div>

      {/* Adresse, annuler */}
      {helperSeesAddress(booking) && <MyAddress bookingId={booking.id} helperName={helper.firstName} place={place} />}
      <form action={cancelBooking.bind(null, booking.id)} className="mt-3 text-center">
        <SubmitButton
          className="text-brand-100 min-h-12 cursor-pointer px-2 underline underline-offset-4 hover:text-white"
          confirm={`Voulez-vous vraiment annuler le rendez-vous avec ${helper.firstName} ?`}
        >
          Annuler ce rendez-vous
        </SubmitButton>
      </form>
    </li>
  );
}
