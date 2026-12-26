import Link from 'next/link';
import type { ReportType } from '@/lib/constants';

type Props = { type: ReportType; id: number; label: string; className?: string };

/** Lien « Signaler… » vers le formulaire. */
export function ReportLink({ type, id, label, className = '' }: Props) {
  return (
    <Link
      href={`/signaler/${type}/${id}`}
      rel="nofollow"
      prefetch={false}
      className={`inline-flex min-h-12 items-center gap-1.5 text-sm no-underline ${className}`}
    >
      <span aria-hidden="true">⚑</span>
      <span className="underline underline-offset-4">{label}</span>
    </Link>
  );
}
