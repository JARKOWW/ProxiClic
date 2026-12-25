import { getCurrentUser } from '@/lib/auth';
import { Footer } from './Footer';
import { Header } from './Header';

type LegalPageProps = {
  title: string;
  /** Date de dernière mise à jour. */
  updatedAt?: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
};

/** Mise en page commune : mentions légales, confidentialité, CGU, accessibilité. */
export async function LegalPage({ title, updatedAt, intro, children }: LegalPageProps) {
  const user = await getCurrentUser();
  return (
    <>
      <Header user={user} />
      <main id="contenu" className="container-page flex-1 py-8 sm:py-10">
        <article className="mx-auto max-w-3xl space-y-6">
          <h1 className="page-title">{title}</h1>
          {updatedAt && <p className="text-ink-soft">Dernière mise à jour : {updatedAt}</p>}
          {intro && <div className="space-y-3 text-lg">{intro}</div>}
          {children}
        </article>
      </main>
      <Footer />
    </>
  );
}

/** Une carte avec son titre. */
export function LegalSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="card space-y-3">
      <h2 id={id} className="text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** E-mail de contact : cliquable s'il est réglé, sinon « [à compléter] » en gras. */
export function ContactEmail({ email, configured }: { email: string; configured: boolean }) {
  if (!configured) return <strong>{email}</strong>;
  return (
    <a href={`mailto:${email}`} className="link break-all">
      {email}
    </a>
  );
}
