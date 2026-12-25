import { reportHref } from '@/lib/legal';

type Props = { subject: string; label?: string; className?: string };

/** Lien « Signaler » : ouvre un e-mail. Caché si LEGAL_CONTACT_EMAIL est vide. */
export function ReportLink({ subject, label = 'Signaler', className = '' }: Props) {
  const href = reportHref(subject);
  if (!href) return null;
  return (
    <a href={href} className={`text-sm underline underline-offset-4 ${className}`}>
      <span aria-hidden="true">⚑ </span>
      {label}
    </a>
  );
}
