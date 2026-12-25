import { redirect } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { requireUser } from '@/lib/auth';
import { unreadTotal } from '@/lib/conversations';
import { SIMPLE_HOME, usesSimpleView } from '@/lib/navigation';

// Données personnelles : page recalculée à chaque visite, jamais en cache.
export const dynamic = 'force-dynamic';

/** Pages des membres (aidants, demandeurs en affichage complet). Pas connecté → page de connexion. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  if (usesSimpleView(user)) redirect(SIMPLE_HOME);

  return (
    <>
      <Header user={user} unread={await unreadTotal(user.id)} />
      <main id="contenu" className="container-page flex-1 py-8 sm:py-10">
        {children}
      </main>
      <Footer />
    </>
  );
}
