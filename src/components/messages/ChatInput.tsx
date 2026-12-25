'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { sendMessage } from '@/actions/messages';
import { TEXT_MAX } from '@/lib/constants';
import type { ChatMessage } from '@/lib/conversations';

const SUGGESTIONS = ['Bonjour !', 'Quand seriez-vous disponible ?', 'Merci beaucoup !'];
const MAX_HEIGHT_PX = 160;

type Props = {
  conversationId: number;
  otherName: string;
  /** Propose des phrases toutes faites (conversation vide). */
  showSuggestions: boolean;
  onSent: (message: ChatMessage) => void;
};

/** Zone de saisie du chat. Entrée = envoyer, Maj + Entrée = nouvelle ligne. */
export function ChatInput({ conversationId, otherName, showSuggestions, onSent }: Props) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // La zone grandit avec le texte, jusqu'à une limite.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, MAX_HEIGHT_PX)}px`;
  }, [draft]);

  function submit() {
    const body = draft.trim();
    if (!body || sending) return;
    setError(null);
    startSending(async () => {
      const result = await sendMessage(conversationId, body);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onSent(result.message);
      setDraft('');
      inputRef.current?.focus();
    });
  }

  return (
    <form
      className="border-line border-t bg-white p-3 sm:p-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {error && (
        <p role="alert" className="field-error mb-2">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      )}

      {/* Phrases toutes faites */}
      {showSuggestions && !draft && (
        <ul className="mb-3 flex flex-wrap gap-2" aria-label="Suggestions de message">
          {SUGGESTIONS.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                className="border-brand-700 text-brand-700 hover:bg-brand-100 min-h-11 cursor-pointer rounded-full border-2 bg-white px-4 font-bold"
                onClick={() => {
                  setDraft(suggestion);
                  inputRef.current?.focus();
                }}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Texte et bouton */}
      <label htmlFor="message-body" className="sr-only">
        Votre message à {otherName}
      </label>
      <div className="border-line-strong focus-within:border-brand-700 focus-within:ring-brand-100 flex items-end gap-2 rounded-[1.75rem] border-2 bg-white p-1.5 pl-5 transition-shadow focus-within:ring-4">
        <textarea
          id="message-body"
          ref={inputRef}
          className="max-h-40 min-h-12 flex-1 resize-none bg-transparent py-2.5 outline-none placeholder:text-[#7a686d]"
          rows={1}
          maxLength={TEXT_MAX.message}
          placeholder={`Écrivez à ${otherName}…`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            // isComposing : clavier japonais, chinois… Entrée y valide un mot, pas le message.
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" className="btn btn-primary shrink-0 px-5 shadow-none" disabled={sending || !draft.trim()}>
          {sending ? 'Envoi…' : 'Envoyer'}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
      <p className="text-ink-soft mt-2 hidden px-2 text-sm sm:block">
        Touche Entrée pour envoyer · Maj + Entrée pour aller à la ligne
      </p>
    </form>
  );
}
