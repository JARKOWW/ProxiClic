import Link from 'next/link';
import type { listConversations } from '@/lib/conversations';
import { displayName, excerpt, formatRelative, pluralize } from '@/lib/format';
import { Avatar } from './Avatar';

type Conversation = Awaited<ReturnType<typeof listConversations>>[number];

type Props = {
  conversations: Conversation[];
  currentUserId: number;
  /** Conversation ouverte. */
  activeId?: number;
};

/** Liste des conversations : page « Messages » sur téléphone, colonne de gauche sur ordinateur. */
export function ConversationList({ conversations, currentUserId, activeId }: Props) {
  return (
    <nav aria-label="Vos conversations">
      <ul className="space-y-1.5">
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            <ConversationLink
              conversation={conversation}
              currentUserId={currentUserId}
              active={conversation.id === activeId}
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}

type LinkProps = { conversation: Conversation; currentUserId: number; active: boolean };

function ConversationLink({ conversation, currentUserId, active }: LinkProps) {
  const { other, last } = conversation;
  const unread = conversation.unread > 0 && !active;

  // Trois couleurs : ouverte (rouge), non lue (rose), normale.
  const linkStyle = active
    ? 'bg-brand-700 shadow-pop text-white'
    : unread
      ? 'bg-brand-100 hover:bg-brand-200'
      : 'hover:bg-brand-50';
  const previewStyle = active ? 'text-white' : unread ? 'text-ink font-bold' : 'text-ink-soft';

  // Début du dernier message, sur une ligne.
  const preview = last
    ? `${last.senderId === currentUserId ? 'Vous : ' : ''}${excerpt(last.body.replace(/\s+/g, ' '), 70)}`
    : 'Nouvelle conversation';

  return (
    <Link
      href={`/messages/${conversation.id}`}
      aria-current={active ? 'page' : undefined}
      className={`flex items-center gap-3 rounded-3xl p-3 no-underline transition-colors ${linkStyle}`}
    >
      {/* Avatar et pastille */}
      <span className="relative">
        <Avatar user={other} />
        {unread && (
          <span className="bg-brand-700 absolute -top-1 -right-1 flex h-7 min-w-7 items-center justify-center rounded-full border-2 border-white px-1 text-sm font-bold text-white">
            {conversation.unread}
            <span className="sr-only"> {pluralize(conversation.unread, 'message non lu', 'messages non lus')}</span>
          </span>
        )}
      </span>

      {/* Nom, heure, demande, dernier message */}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-2">
          <span className="truncate text-lg font-bold">{displayName(other)}</span>
          {last && (
            <span className={`shrink-0 text-sm ${active ? 'text-brand-100' : 'text-ink-soft'}`}>
              {formatRelative(last.createdAt).replace('il y a ', '')}
            </span>
          )}
        </span>
        <span className={`block truncate text-sm font-bold ${active ? 'text-brand-100' : 'text-brand-700'}`}>
          {conversation.requestTitle}
        </span>
        <span className={`block truncate ${previewStyle}`}>{preview}</span>
      </span>
    </Link>
  );
}
