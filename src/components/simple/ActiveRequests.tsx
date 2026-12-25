import { cancelRequest } from '@/actions/requests';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { CATEGORIES } from '@/lib/constants';
import { pluralize } from '@/lib/format';
import type { SimpleSpace } from '@/lib/simple-space';

type Request = SimpleSpace['activeRequests'][number];

/** Demandes en cours : où elles en sont, et un lien pour annuler. */
export function ActiveRequests({ requests }: { requests: Request[] }) {
  if (requests.length === 0) return null;
  return (
    <section aria-labelledby="demandes-titre">
      <h2 id="demandes-titre" className="simple-label">
        Vos demandes
      </h2>
      <ul className="card divide-line divide-y p-0 sm:p-0">
        {requests.map((request) => (
          <li key={request.id} className="flex items-center gap-4 p-5 sm:px-7">
            <span aria-hidden="true" className="text-2xl">
              {CATEGORIES[request.category].icon}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{request.title}</p>
              <p className="text-ink-soft text-sm">{progressOf(request)}</p>
            </div>
            <form action={cancelRequest.bind(null, request.id)}>
              <SubmitButton
                className="text-ink-soft hover:text-ink min-h-12 cursor-pointer px-2 text-sm underline underline-offset-4"
                confirm="Voulez-vous vraiment annuler cette demande ? Les rendez-vous associés seront annulés."
              >
                Annuler<span className="sr-only"> la demande : {request.title}</span>
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** « Rendez-vous fixé », « 2 propositions reçues » ou « En attente d'un voisin ». */
function progressOf({ bookings }: Request): string {
  if (bookings.some((booking) => booking.status === 'confirmed')) return 'Rendez-vous fixé';
  const pending = bookings.filter((booking) => booking.status === 'pending').length;
  if (pending === 0) return 'En attente d’un voisin';
  return `${pending} ${pluralize(pending, 'proposition reçue', 'propositions reçues')}`;
}
