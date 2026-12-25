import { FaqAndSafety } from '@/components/home/FaqAndSafety';
import { GradesList } from '@/components/home/GradesList';
import { Hero } from '@/components/home/Hero';
import { JoinUs } from '@/components/home/JoinUs';
import { KeyFigures } from '@/components/home/KeyFigures';
import { LatestReviews } from '@/components/home/LatestReviews';
import { OpenRequests } from '@/components/home/OpenRequests';
import { Steps } from '@/components/home/Steps';
import { TopHelpers } from '@/components/home/TopHelpers';
import { Topics } from '@/components/home/Topics';
import { Flash } from '@/components/layout/Flash';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getCurrentUser } from '@/lib/auth';
import { communityStats, latestOpenRequests, latestReviews, topHelpers } from '@/lib/stats';

// Chiffres et avis viennent de la base : page recalculée à chaque visite.
export const dynamic = 'force-dynamic';

/** Accueil. Un bloc = un fichier dans components/home/. Changer l'ordre = déplacer une ligne ici. */
export default async function HomePage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const [user, stats, helpers, reviews, openRequests] = await Promise.all([
    getCurrentUser(),
    communityStats(),
    topHelpers(3),
    latestReviews(6),
    latestOpenRequests(3),
  ]);

  return (
    <>
      <Header user={user} />
      <main id="contenu" className="reveal-page flex-1 overflow-x-clip">
        {ok && (
          <div className="container-page pt-6">
            <Flash code={ok} />
          </div>
        )}
        <Hero user={user} stats={stats} helpers={helpers} />
        <KeyFigures stats={stats} />
        <Topics />
        <Steps />
        <TopHelpers helpers={helpers} />
        <GradesList />
        <LatestReviews reviews={reviews} />
        <OpenRequests requests={openRequests} user={user} />
        <FaqAndSafety />
        {!user && <JoinUs />}
      </main>
      <Footer />
    </>
  );
}
