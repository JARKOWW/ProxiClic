import { redirect } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { getCurrentUser } from '@/lib/auth';
import { homeFor } from '@/lib/navigation';

/** Pages connexion, inscription, mot de passe. Déjà connecté → renvoyé chez lui. */
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user));

  return (
    <>
      <Header user={null} />
      <main id="contenu" className="container-page flex-1 py-10">
        <div className="mx-auto max-w-2xl">{children}</div>
      </main>
      <Footer />
    </>
  );
}
