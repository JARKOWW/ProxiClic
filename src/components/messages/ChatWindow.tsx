'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChatMessage } from '@/lib/conversations';
import { MESSAGES_READ_EVENT } from '@/lib/events';
import { ChatInput } from './ChatInput';
import { ChatLine } from './ChatLine';

type Props = {
  conversationId: number;
  currentUserId: number;
  /** L'autre personne. */
  other: { id: number; firstName: string };
  initialMessages: ChatMessage[];
};

/** Discussion : les messages en haut, la zone de saisie en bas. */
export function ChatWindow({ conversationId, currentUserId, other, initialMessages }: Props) {
  const { messages, append } = useLiveMessages(conversationId, currentUserId, initialMessages);

  // Nouveau message → on descend tout en bas.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  return (
    <div className="flex h-[68vh] min-h-[30rem] flex-col">
      <div
        ref={listRef}
        role="log"
        aria-live="polite"
        aria-label={`Conversation avec ${other.firstName}`}
        tabIndex={0}
        className="bg-brand-50 flex-1 overflow-y-auto px-3 py-5 sm:px-6"
        style={{
          backgroundImage: 'radial-gradient(circle, rgb(139 0 0 / 0.07) 1.2px, transparent 1.2px)',
          backgroundSize: '22px 22px',
        }}
      >
        {messages.length === 0 && <EmptyChat firstName={other.firstName} />}
        {messages.map((message, index) => (
          <ChatLine
            key={message.id}
            message={message}
            previous={messages[index - 1]}
            next={messages[index + 1]}
            mine={message.senderId === currentUserId}
            other={other}
          />
        ))}
      </div>

      <ChatInput
        conversationId={conversationId}
        otherName={other.firstName}
        showSuggestions={messages.length === 0}
        onSent={(message) => append([message])}
      />
    </div>
  );
}

function EmptyChat({ firstName }: { firstName: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center text-center">
      <span
        aria-hidden="true"
        className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-4xl shadow-sm"
      >
        👋
      </span>
      <p className="mt-4 text-xl font-bold">Dites bonjour à {firstName} !</p>
      <p className="text-ink-soft mt-1 max-w-sm">Présentez-vous en quelques mots pour démarrer la conversation.</p>
    </div>
  );
}

// ─── Réception des nouveaux messages ───

const REFRESH_EVERY_MS = 3000;

/** Prévient la pastille du menu : des messages viennent d'être lus. */
const announceRead = () => window.dispatchEvent(new Event(MESSAGES_READ_EVENT));

/** Demande les nouveaux messages au serveur toutes les 3 secondes, si l'onglet est visible. */
function useLiveMessages(conversationId: number, currentUserId: number, initialMessages: ChatMessage[]) {
  const [messages, setMessages] = useState(initialMessages);
  // Numéro du dernier message reçu : on ne demande que la suite.
  const lastId = useRef(initialMessages.at(-1)?.id ?? 0);

  /** Ajoute des messages, sans doublon. */
  function append(incoming: ChatMessage[]) {
    if (incoming.length === 0) return;
    setMessages((current) => {
      const known = new Set(current.map((message) => message.id));
      const fresh = incoming.filter((message) => !known.has(message.id));
      return fresh.length ? [...current, ...fresh].sort((a, b) => a.id - b.id) : current;
    });
    lastId.current = Math.max(lastId.current, ...incoming.map((message) => message.id));
  }

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      if (document.hidden) return;
      try {
        const response = await fetch(`/api/conversations/${conversationId}/messages?after=${lastId.current}`, {
          cache: 'no-store',
        });
        if (!response.ok || cancelled) return;
        const data: { messages: ChatMessage[] } = await response.json();
        if (cancelled) return;
        append(data.messages);
        if (data.messages.some((message) => message.senderId !== currentUserId)) announceRead();
      } catch {
        // Coupure réseau : on réessaie au prochain tour.
      }
    }

    // La page vient de marquer la conversation comme lue.
    announceRead();
    const timer = setInterval(refresh, REFRESH_EVERY_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [conversationId, currentUserId]);

  return { messages, append };
}
