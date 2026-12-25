import type { SessionUser } from '@/lib/auth';
import { AddressForm } from './AddressForms';

/** Rendez-vous confirmé, côté demandeur : l'adresse donnée à l'aidant, à déplier pour la corriger. */
export function MyAddress({ bookingId, helperName, user }: { bookingId: number; helperName: string; user: SessionUser }) {
  return (
    <details className="simple-fold text-ink border-line mt-5 rounded-2xl border bg-white px-4 py-2" open={!user.address}>
      <summary>
        <span className="min-w-0">
          {user.address ? (
            <>
              Votre adresse, visible par {helperName} :{' '}
              <span className="font-normal break-words">
                {user.address}, {user.postalCode} {user.city}
              </span>
            </>
          ) : (
            `${helperName} attend votre adresse`
          )}
        </span>
      </summary>
      <div className="mt-3 mb-3">
        <AddressForm
          id={`mon-adresse-${bookingId}`}
          place={{ address: user.address, postalCode: user.postalCode, city: user.city }}
        />
      </div>
    </details>
  );
}
