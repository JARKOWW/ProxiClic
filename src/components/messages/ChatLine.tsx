import type { ChatMessage } from '@/lib/conversations';
import { formatDate, formatTime } from '@/lib/format';
import { DAY } from '@/lib/time';
import { Avatar } from './Avatar';

type Props = {
  message: ChatMessage;
  previous?: ChatMessage;
  next?: ChatMessage;
  /** Écrit par la personne connectée ? */
  mine: boolean;
  other: { id: number; firstName: string };
};

/** Un message du chat : date si nouveau jour, puis carte de rendez-vous et/ou bulle de texte. */
export function ChatLine({ message, previous, next, mine, other }: Props) {
  const { event, text } = splitMessage(message.body);
  const author = mine ? 'Vous' : other.firstName;
  const time = formatTime(message.createdAt);

  // Messages à la suite de la même personne = un groupe : une seule heure, un seul avatar.
  const newDay = !previous || !sameDay(previous, message);
  const firstOfGroup = !!event || !previous || !sameGroup(previous, message);
  const lastOfGroup = !!event || !next || !sameGroup(next, message);

  return (
    <div className={firstOfGroup ? 'mt-4 first:mt-0' : 'mt-1'}>
      {/* Date */}
      {newDay && (
        <p className="my-5 flex justify-center first:mt-0">
          <span className="text-ink-soft rounded-full bg-white px-4 py-1 text-sm font-bold shadow-sm">
            {dayLabel(message.createdAt)}
          </span>
        </p>
      )}

      {/* Carte de rendez-vous */}
      {event && (
        <div
          className={`mx-auto my-2 flex max-w-md items-center gap-3 rounded-2xl border-2 px-4 py-3 ${EVENT_STYLES[event.icon]}`}
        >
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-2xl"
          >
            {event.icon}
          </span>
          <p className="leading-snug">
            <span className="block font-bold">{event.title}</span>
            <span className="text-sm opacity-80">
              {author} · {time}
            </span>
          </p>
        </div>
      )}

      {/* Bulle */}
      {text && (
        <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
          {!mine && (lastOfGroup ? <Avatar user={other} size="h-9 w-9 text-sm" /> : <span className="w-9 shrink-0" />)}
          <div
            className={`max-w-[82%] px-4 py-2.5 sm:max-w-[70%] ${
              mine
                ? `bg-brand-700 rounded-3xl text-white ${lastOfGroup ? 'rounded-br-md' : ''}`
                : `border-line text-ink rounded-3xl border bg-white shadow-sm ${lastOfGroup ? 'rounded-bl-md' : ''}`
            }`}
          >
            <span className="sr-only">{author} : </span>
            <p className="break-words whitespace-pre-wrap">{text}</p>
            {lastOfGroup && (
              <p className={`mt-0.5 text-right text-sm ${mine ? 'text-brand-100' : 'text-ink-soft'}`}>{time}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Messages automatiques de rendez-vous ───

// Écrits par actions/bookings.ts. Reconnus grâce à leur emoji : le changer là-bas = le changer ici.
const EVENT_PREFIX = /^(📅|✅|❌)\s*/u;
const EVENT_STYLES: Record<string, string> = {
  '📅': 'border-brand-200 bg-white text-ink', // proposé
  '✅': 'border-ok-ink bg-ok-bg text-ok-ink', // confirmé
  '❌': 'border-line-strong bg-mute-bg text-mute-ink', // annulé
};

/** Sépare la carte de rendez-vous et le petit mot écrit dessous (après une ligne vide). */
function splitMessage(body: string) {
  const icon = body.match(EVENT_PREFIX)?.[1];
  if (!icon) return { event: null, text: body };
  const [title, ...rest] = body.split('\n\n');
  return { event: { icon, title: title.replace(EVENT_PREFIX, '') }, text: rest.join('\n\n') };
}

// ─── Jours et groupes ───

const sameDay = (a: ChatMessage, b: ChatMessage) => formatDate(a.createdAt) === formatDate(b.createdAt);

/** Même groupe = même personne, même jour, et le voisin n'est pas une carte de rendez-vous. */
const sameGroup = (neighbor: ChatMessage, message: ChatMessage) =>
  neighbor.senderId === message.senderId && sameDay(neighbor, message) && !EVENT_PREFIX.test(neighbor.body);

function dayLabel(date: string): string {
  const day = formatDate(date);
  if (day === formatDate(new Date())) return 'Aujourd’hui';
  if (day === formatDate(Date.now() - DAY)) return 'Hier';
  return day;
}
