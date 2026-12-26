import { ReportLink } from '@/components/reports/ReportLink';
import { displayName, formatShort } from '@/lib/format';
import type { SimpleSpace } from '@/lib/simple-space';
import { SimpleMessageForm } from './SimpleMessageForm';

type Thread = SimpleSpace['threads'][number];

/** Messages : on voit le dernier de chaque voisin. On déplie pour lire la suite et répondre. */
export function SimpleMessages({ threads, userId }: { threads: Thread[]; userId: number }) {
  if (threads.length === 0) return null;
  return (
    <section aria-labelledby="messages-titre">
      <h2 id="messages-titre" className="simple-label">
        Messages
      </h2>
      <ul className="card divide-line divide-y p-0 sm:p-0">
        {threads.map((thread) => (
          <li key={thread.id} className="p-5 sm:px-7">
            <ThreadFold thread={thread} userId={userId} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ThreadFold({ thread, userId }: { thread: Thread; userId: number }) {
  const { helper, last } = thread;

  return (
    <details className="simple-fold">
      {/* Replié : nom et dernier message */}
      <summary>
        <span className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden="true"
            className="bg-brand-100 text-brand-800 flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xl"
          >
            {helper.firstName.charAt(0)}
          </span>
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              {displayName(helper)}
              {thread.unread > 0 && (
                <span className="bg-brand-700 rounded-full px-2.5 py-0.5 text-sm text-white">Nouveau</span>
              )}
            </span>
            <span className="text-ink-soft line-clamp-1 font-normal">
              {last.senderId === userId ? 'Vous : ' : ''}
              {last.body}
            </span>
          </span>
        </span>
      </summary>

      {/* Déplié : derniers messages et réponse */}
      <ol className="mt-4 space-y-2" aria-label={`Derniers messages avec ${helper.firstName}`}>
        {thread.messages.map((message) => {
          const mine = message.senderId === userId;
          return (
            <li
              key={message.id}
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${mine ? 'bg-mute-bg ml-auto' : 'bg-brand-50'}`}
            >
              <p className="text-ink-soft text-sm">
                {mine ? 'Vous' : helper.firstName}, {formatShort(message.createdAt)}
              </p>
              <p className="whitespace-pre-wrap">{message.body}</p>
            </li>
          );
        })}
      </ol>
      <div className="mt-4">
        <SimpleMessageForm conversationId={thread.id} otherName={helper.firstName} />
      </div>
      <p className="mt-2">
        <ReportLink type="discussion" id={thread.id} label="Signaler cette discussion" className="text-ink-soft" />
      </p>
    </details>
  );
}
