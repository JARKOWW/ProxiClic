import type { Metadata } from 'next';
import Link from 'next/link';
import { setSimpleView } from '@/actions/profile';
import { Flash } from '@/components/layout/Flash';
import { ActiveRequests } from '@/components/simple/ActiveRequests';
import { AskForHelp } from '@/components/simple/AskForHelp';
import { ConfirmedBookings } from '@/components/simple/ConfirmedBookings';
import { Proposals } from '@/components/simple/Proposals';
import { ReviewsToGive } from '@/components/simple/ReviewsToGive';
import { SimpleMessages } from '@/components/simple/SimpleMessages';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { placeOf } from '@/lib/address';
import { requireUser } from '@/lib/auth';
import { loadSimpleSpace } from '@/lib/simple-space';

export const metadata: Metadata = { title: 'Mon espace' };

/** Affichage simplifié : tout sur une page. En haut ce qui demande une action, le reste est replié. */
export default async function SimpleHomePage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const user = await requireUser();
  const { ok } = await searchParams;
  const { confirmed, proposals, toReview, threads, activeRequests } = await loadSimpleSpace(user.id);
  const place = placeOf(user);
  const nothingToDo = confirmed.length === 0 && proposals.length === 0 && toReview.length === 0;

  return (
    <div className="space-y-10">
      <Flash code={ok} />
      <div>
        <h1 className="text-4xl">Bonjour {user.firstName}</h1>
        <p className="text-ink-soft mt-2 text-lg">
          {nothingToDo ? 'Rien à faire pour le moment.' : 'Voici ce qui vous attend.'}
        </p>
      </div>

      <ConfirmedBookings bookings={confirmed} place={place} />
      <Proposals proposals={proposals} place={place} />
      <ReviewsToGive bookings={toReview} />
      <SimpleMessages threads={threads} userId={user.id} />
      <AskForHelp open={nothingToDo && activeRequests.length === 0} />
      <ActiveRequests requests={activeRequests} />

      {/* Compte et affichage */}
      <p className="text-center">
        <Link href="/mon-compte" className="link">
          Mon mot de passe, mes données, supprimer mon compte
        </Link>
      </p>
      <form action={setSimpleView.bind(null, false)} className="text-center">
        <SubmitButton className="text-ink-soft hover:text-ink min-h-12 cursor-pointer px-2 underline underline-offset-4">
          Passer à l’affichage complet
        </SubmitButton>
      </form>
    </div>
  );
}
