import { redirect } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { requireUser } from '@/lib/auth';
import { homeFor, usesSimpleView } from '@/lib/navigation';

// Rendez-vous et messages toujours à jour : page recalculée à chaque visite.
export const dynamic = 'force-dynamic';

/** Pages de l'affichage simplifié. Les autres membres sont renvoyés chez eux. */
export default async function SimpleLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (!usesSimpleView(user)) redirect(homeFor(user));

  return (
    <>
      <Header user={user} />
      <main id="contenu" className="container-page flex-1 py-8 sm:py-10">
        <div className="mx-auto max-w-xl">{children}</div>
      </main>
      <Footer />
    </>
  );
}
