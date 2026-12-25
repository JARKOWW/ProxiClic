import { AddressForm } from '@/components/account/AddressForm';
import type { Place } from '@/lib/address';

/** Rendez-vous confirmé, côté demandeur : l'adresse donnée à l'aidant. On déplie pour la corriger. */
export function MyAddress({ bookingId, helperName, place }: { bookingId: number; helperName: string; place: Place }) {
  return (
    <details
      className="simple-fold text-ink border-line mt-5 rounded-2xl border bg-white px-4 py-2"
      open={!place.address}
    >
      <summary>
        <span className="min-w-0">
          {place.address ? (
            <>
              Votre adresse, visible par {helperName} :{' '}
              <span className="font-normal break-words">
                {place.address}, {place.postalCode} {place.city}
              </span>
            </>
          ) : (
            `${helperName} attend votre adresse`
          )}
        </span>
      </summary>
      <div className="mt-3 mb-3">
        <AddressForm id={`mon-adresse-${bookingId}`} place={place} />
      </div>
    </details>
  );
}
