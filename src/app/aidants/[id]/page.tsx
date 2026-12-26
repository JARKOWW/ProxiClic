import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HelperIntro } from '@/components/helpers/HelperIntro';
import { HelperRatings } from '@/components/helpers/HelperRatings';
import { HelperReviews } from '@/components/helpers/HelperReviews';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { ReportLink } from '@/components/reports/ReportLink';
import { PhotoGallery } from '@/components/reviews/PhotoGallery';
import { getCurrentUser } from '@/lib/auth';
import { displayName } from '@/lib/format';
import { helperProfile } from '@/lib/stats';
import { idSchema } from '@/lib/validation';

// Avis et chiffres viennent de la base : page recalculée à chaque visite.
export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

async function loadProfile(params: Props['params']) {
  const id = idSchema.safeParse((await params).id);
  return id.success ? helperProfile(id.data) : null;
}

/** Titre de l'onglet. */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await loadProfile(params);
  if (!profile) return { title: 'Aidant introuvable' };
  return { title: `${displayName(profile.helper)}, aidant à ${profile.helper.neighborhood}` };
}

/** Profil public d'un aidant. Visible sans compte. */
export default async function HelperProfilePage({ params }: Props) {
  const [user, profile] = await Promise.all([getCurrentUser(), loadProfile(params)]);
  if (!profile) notFound();
  const { helper, stats, reviews, distribution, tagCounts } = profile;

  // Toutes les photos de tous ses avis.
  const photos = reviews.flatMap((review) =>
    review.photos.map((photo) => ({
      id: photo.id,
      caption: `${review.booking.request.title} — avis de ${displayName(review.author)}`,
    })),
  );

  return (
    <>
      <Header user={user} />
      <main id="contenu" className="container-page flex-1 py-8 sm:py-10">
        <div className="mx-auto max-w-3xl">
          {user?.id === helper.id && (
            <p className="mb-4">
              <Link href="/profil" className="link">
                ← Modifier mon profil
              </Link>
            </p>
          )}

          <HelperIntro helper={helper} stats={stats} />
          {user?.id !== helper.id && (
            <p className="text-right">
              <ReportLink type="profil" id={helper.id} label="Signaler ce profil" className="text-ink-soft" />
            </p>
          )}
          <HelperRatings stats={stats} distribution={distribution} tagCounts={tagCounts} />
          {photos.length > 0 && (
            <section className="card mt-6" aria-labelledby="photos">
              <h2 id="photos" className="text-2xl">
                Photos des interventions
              </h2>
              <p className="text-ink-soft mt-1 mb-4">Partagées par les voisins dans leurs avis.</p>
              <PhotoGallery photos={photos} label={`Photos des interventions de ${displayName(helper)}`} size="lg" />
            </section>
          )}
          <HelperReviews reviews={reviews} helperName={helper.firstName} />
          {!user && <NeedHelp />}
        </div>
      </main>
      <Footer />
    </>
  );
}

/** Invitation à s'inscrire, pour les visiteurs. */
function NeedHelp() {
  return (
    <section className="bg-brand-100 mt-8 rounded-3xl p-6 text-center sm:p-8">
      <h2 className="text-2xl">Besoin d’un coup de main ?</h2>
      <p className="mx-auto mt-2 max-w-md">
        Créez un compte gratuit, publiez votre demande et recevez des propositions d’aidants de votre quartier.
      </p>
      <Link href="/inscription?role=client" className="btn btn-primary btn-lg mt-5">
        J’ai besoin d’aide <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
