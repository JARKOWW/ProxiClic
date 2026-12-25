import { formatDate } from '@/lib/format';

/** Réponse de l'aidant, sous un avis. */
export function ReviewReply({ title, reply, repliedAt }: { title: string; reply: string; repliedAt: Date | null }) {
  return (
    <div className="border-brand-200 mt-4 border-l-4 pl-4">
      <p className="text-sm font-bold">
        <span aria-hidden="true">↩ </span>
        {title}
        {repliedAt && <span className="text-ink-soft font-normal"> · le {formatDate(repliedAt)}</span>}
      </p>
      <p className="mt-1 whitespace-pre-wrap">{reply}</p>
    </div>
  );
}
