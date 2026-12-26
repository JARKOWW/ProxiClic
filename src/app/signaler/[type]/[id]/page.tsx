import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { ContactEmail } from '@/components/layout/LegalPage';
import { ReportForm } from '@/components/reports/ReportForm';
import { getCurrentUser } from '@/lib/auth';
import { REPORT_MESSAGES_SHOWN } from '@/lib/constants';
import { legalInfo } from '@/lib/legal';
import { findReportTarget } from '@/lib/reports';
import { reportTargetSchema } from '@/lib/validation';

export const metadata: Metadata = { title: 'Signaler', robots: { index: false } };

type Props = { params: Promise<{ type: string; id: string }> };

/** /signaler/profil/12, /signaler/discussion/5… Même page pour tous les affichages. */
export default async function ReportPage({ params }: Props) {
  const parsed = reportTargetSchema.safeParse(await params);
  if (!parsed.success) notFound();
  const { type, id } = parsed.data;

  const user = await getCurrentUser();
  const target = user && (await findReportTarget(type, id, user));
  if (user && !target) notFound();

  return (
    <>
      <Header user={user} />
      <main id="contenu" className="container-page flex-1 py-8 sm:py-10">
        <div className="mx-auto max-w-xl">
          <h1 className="page-title">Signaler {target?.title}</h1>
          <p className="mt-3 font-bold">En cas de danger immédiat, appelez le 17 ou le 112.</p>
          {target ? (
            <>
              <ul className="text-ink-soft mt-3 mb-8 list-disc space-y-1 pl-6">
                <li>Seuls les administrateurs du site lisent votre signalement.</li>
                <li>La personne signalée n’est pas prévenue.</li>
                {type === 'discussion' && (
                  <li>
                    Les {REPORT_MESSAGES_SHOWN} derniers messages de cette discussion leur seront transmis avec votre
                    signalement.
                  </li>
                )}
              </ul>
              <ReportForm type={type} id={id} back={target.back} />
            </>
          ) : (
            <VisitorHelp />
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

/** Pas connecté : se connecter, ou écrire à l'adresse de contact. */
function VisitorHelp() {
  const { contactEmail, contactConfigured } = legalInfo();
  return (
    <div className="card mt-8 space-y-4">
      <p>Pour envoyer un signalement, connectez-vous, puis revenez sur cette page.</p>
      {contactConfigured && (
        <p>
          Vous n’avez pas de compte ? Écrivez à <ContactEmail email={contactEmail} configured /> en indiquant la page
          concernée.
        </p>
      )}
      <Link href="/connexion" className="btn btn-primary btn-lg">
        Se connecter
      </Link>
    </div>
  );
}
