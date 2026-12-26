import Link from 'next/link';
import { adminCancelRequest, closeReport, deleteReview } from '@/actions/admin';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { AdminReport, reportsForAdmin } from '@/lib/admin';
import { isAdmin } from '@/lib/auth';
import { REPORT_REASONS, REPORT_TYPE_LABELS } from '@/lib/constants';
import { formatDate, formatRelative } from '@/lib/format';
import { BlockButton } from './MembersSection';

/** Signalements des membres : à traiter en haut, déjà traités repliés en dessous. */
export function ReportsSection({ reports }: { reports: Awaited<ReturnType<typeof reportsForAdmin>> }) {
  const { openTotal, open, handled } = reports;
  return (
    <section aria-labelledby="signalements" className="mt-10">
      <h2 id="signalements" className="text-3xl">
        Signalements à traiter ({openTotal})
      </h2>
      {open.length === 0 && <p className="text-ink-soft mt-3">Aucun signalement en attente.</p>}
      {open.length < openTotal && (
        <p className="text-ink-soft mt-3 text-sm">
          Les {open.length} plus anciens sont affichés. Les suivants apparaissent quand vous en traitez.
        </p>
      )}
      <ul className="mt-4 space-y-3">
        {open.map((report) => (
          <ReportCard key={report.id} report={report} />
        ))}
      </ul>
      {handled.length > 0 && (
        <details className="mt-4">
          <summary className="text-brand-700 cursor-pointer font-bold">Derniers signalements traités</summary>
          <ul className="mt-4 space-y-3">
            {handled.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function ReportCard({ report }: { report: AdminReport }) {
  const { reporter, reported } = report;
  const name = `${reported.firstName} ${reported.lastName}`;

  return (
    <li className="card p-4 sm:p-5">
      {/* Quoi, qui, quand */}
      <p className="flex flex-wrap items-center gap-2">
        <span className="badge bg-warn-bg text-warn-ink">{REPORT_REASONS[report.reason]}</span>
        {reported.blockedAt && <span className="badge bg-brand-700 text-white">Membre suspendu</span>}
      </p>
      <p className="mt-2 text-lg font-bold">
        {REPORT_TYPE_LABELS[report.type]} · membre mis en cause : {name}
      </p>
      <p className="text-ink-soft text-sm">
        N° {report.id} · signalé par {reporter.firstName} {reporter.lastName} · {formatRelative(report.createdAt)}
        {report.handledAt && ` · traité le ${formatDate(report.handledAt)}`}
      </p>
      {report.details && <p className="mt-2 whitespace-pre-wrap">« {report.details} »</p>}
      <details className="mt-2">
        <summary className="text-brand-700 cursor-pointer text-sm font-bold">Voir le contenu signalé</summary>
        <p className="bg-mute-bg mt-2 max-h-96 overflow-y-auto rounded-xl p-4 whitespace-pre-wrap">{report.content}</p>
      </details>

      {/* Que faire */}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!report.handledAt && (
          <form action={closeReport.bind(null, report.id)}>
            <SubmitButton className="btn btn-primary min-h-10 py-1.5 text-sm">Marquer comme traité</SubmitButton>
          </form>
        )}
        {report.removable && <RemoveButton report={report} />}
        {!isAdmin(reported) && <BlockButton member={reported} name={name} />}
        <a
          href={`mailto:${reporter.email}?subject=${encodeURIComponent('Votre signalement sur Proxi’Clic')}`}
          className="link text-sm"
        >
          Répondre à {reporter.firstName}
        </a>
        <Link href={`/admin?q=${encodeURIComponent(reported.email)}`} className="link text-sm">
          Fiche de {reported.firstName}
        </Link>
      </div>
    </li>
  );
}

/** Retire l'avis ou la demande. Un profil ou une discussion ne se retire pas : on suspend le membre. */
function RemoveButton({ report }: { report: AdminReport }) {
  const isReview = report.type === 'avis';
  const remove = isReview ? deleteReview : adminCancelRequest;
  return (
    <form action={remove.bind(null, report.targetId)}>
      <SubmitButton
        className="btn btn-quiet min-h-10 py-1.5 text-sm"
        confirm={isReview ? 'Retirer cet avis et ses photos ?' : 'Retirer cette demande ?'}
      >
        {isReview ? 'Retirer l’avis' : 'Retirer la demande'}
      </SubmitButton>
    </form>
  );
}
