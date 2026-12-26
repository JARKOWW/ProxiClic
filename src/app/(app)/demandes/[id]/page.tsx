import { desc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cancelRequest } from '@/actions/requests';
import { Flash } from '@/components/layout/Flash';
import { ReportLink } from '@/components/reports/ReportLink';
import { HelperAnswer } from '@/components/requests/HelperAnswer';
import { ReceivedProposals } from '@/components/requests/ReceivedProposals';
import { CategoryBadge, RequestStatusBadge } from '@/components/ui/badges';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { db } from '@/db';
import { bookings, conversations, requests } from '@/db/schema';
import { placeOf } from '@/lib/address';
import { requireUser } from '@/lib/auth';
import { ACTIVE_BOOKING_STATUSES, ACTIVE_REQUEST_STATUSES } from '@/lib/constants';
import { displayName, formatRelative } from '@/lib/format';
import { canViewRequest } from '@/lib/requests';
import { allHelperStats } from '@/lib/stats';
import { idSchema } from '@/lib/validation';

export const metadata: Metadata = { title: 'Détail de la demande' };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string }> };

/** Une demande. En bas : l'aidant répond, le demandeur voit les propositions reçues. */
export default async function RequestDetailPage({ params, searchParams }: Props) {
  const user = await requireUser();
  const { ok } = await searchParams;
  const id = idSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const request = await db.query.requests.findFirst({
    where: eq(requests.id, id.data),
    with: { client: true, bookings: { with: { helper: true }, orderBy: desc(bookings.createdAt) } },
  });
  if (!request || !canViewRequest(user, request)) notFound();

  const isOwner = request.clientId === user.id;
  const myBookings = request.bookings.filter((booking) => booking.helperId === user.id);

  const threads = await db.query.conversations.findMany({
    where: eq(conversations.requestId, request.id),
    columns: { id: true, helperId: true },
  });
  const conversationByHelper = new Map(threads.map((thread) => [thread.helperId, thread.id]));
  const clientName = displayName(request.client);

  return (
    <div className="mx-auto max-w-3xl">
      <Flash code={ok} />
      <p>
        <Link href={isOwner ? '/mes-demandes' : '/demandes'} className="link">
          ← {isOwner ? 'Mes demandes' : 'Toutes les demandes'}
        </Link>
      </p>

      {/* La demande */}
      <article className="card mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={request.category} />
          <RequestStatusBadge status={request.status} />
        </div>
        <h1 className="mt-4 text-3xl">{request.title}</h1>
        <p className="text-ink-soft mt-2">
          {isOwner ? 'Vous' : clientName} · {request.neighborhood}, {request.city} · publiée{' '}
          {formatRelative(request.createdAt)}
        </p>
        <p className="mt-5 text-lg whitespace-pre-wrap">{request.description}</p>
        {request.availability && (
          <p className="bg-brand-50 mt-5 rounded-xl p-4">
            <strong>Disponibilités :</strong> {request.availability}
          </p>
        )}
        {isOwner && ACTIVE_REQUEST_STATUSES.includes(request.status) && (
          <form action={cancelRequest.bind(null, request.id)} className="border-line mt-6 border-t pt-5">
            <SubmitButton
              className="btn btn-quiet"
              confirm="Voulez-vous vraiment annuler cette demande ? Les rendez-vous associés seront annulés."
            >
              Annuler ma demande
            </SubmitButton>
          </form>
        )}
        {!isOwner && (
          <p className="mt-2 text-right">
            <ReportLink type="demande" id={request.id} label="Signaler cette demande" className="text-ink-soft" />
          </p>
        )}
      </article>

      {isOwner ? (
        <ReceivedProposals
          proposals={request.bookings}
          requestOpen={request.status === 'open'}
          place={placeOf(user)}
          stats={await allHelperStats()}
          conversations={conversationByHelper}
        />
      ) : (
        <HelperAnswer
          request={request}
          clientName={clientName}
          myBooking={myBookings.find((booking) => ACTIVE_BOOKING_STATUSES.includes(booking.status))}
          conversationId={conversationByHelper.get(user.id)}
        />
      )}
    </div>
  );
}
