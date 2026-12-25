// Mise en forme pour l'affichage : dates, durées, noms, notes, téléphone.
import { DURATION_LABELS, DURATIONS } from './constants';

// ─── Dates (toujours à l'heure de Paris, même si le serveur est ailleurs) ───

export const TIME_ZONE = 'Europe/Paris';
const LOCALE = 'fr-FR';

type AnyDate = Date | string | number;

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, ...options });
  return (date: AnyDate) => format.format(new Date(date));
};

/** « jeudi 12 novembre à 14:00 » */
export const formatDateTime = formatter({
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** « 12 novembre 2026 » */
export const formatDate = formatter({ day: 'numeric', month: 'long', year: 'numeric' });

/** « 14:00 » */
export const formatTime = formatter({ hour: '2-digit', minute: '2-digit' });

/** « 14 h 00 » */
export const formatHour = (date: AnyDate) => formatTime(date).replace(':', ' h ');

/** « 12 nov., 14:00 » */
export const formatShort = formatter({ day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const weekdayAndDay = formatter({ weekday: 'long', day: 'numeric', month: 'long' });

/** « Jeudi 12 novembre » */
export function formatDay(date: AnyDate): string {
  const text = weekdayAndDay(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const relative = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });

/** « il y a 3 heures », « hier », « il y a 2 jours ». Plus de 30 jours : la date. */
export function formatRelative(date: Date): string {
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const elapsed = Math.abs(seconds);
  if (elapsed < 60) return "à l'instant";
  if (elapsed < 3600) return relative.format(Math.round(seconds / 60), 'minute');
  if (elapsed < 86_400) return relative.format(Math.round(seconds / 3600), 'hour');
  if (elapsed < 30 * 86_400) return relative.format(Math.round(seconds / 86_400), 'day');
  return `le ${formatDate(date)}`;
}

/** Date (AAAA-MM-JJ) + heure (HH:MM) de Paris → instant exact. Gère l'heure d'été et l'heure d'hiver. */
export function parisToDate(date: string, time: string): Date {
  // 1. On fait comme si c'était l'heure UTC.
  const asUtc = new Date(`${date}T${time}:00Z`);
  // 2. On regarde quelle heure il est à Paris à ce moment-là.
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(asUtc);
  const get = (type: string) => Number(parts.find((part) => part.type === type)!.value);
  const inParis = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  // 3. On retire le décalage.
  return new Date(asUtc.getTime() - (inParis - asUtc.getTime()));
}

// ─── Durées et nombres ───

/** 90 → « 1 h 30 » */
export function formatDuration(minutes: number): string {
  return (DURATIONS as readonly number[]).includes(minutes)
    ? DURATION_LABELS[minutes as (typeof DURATIONS)[number]]
    : `${minutes} minutes`;
}

const oneDecimal = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 4.75 → « 4,8 » */
export const formatRating = (value: number) => oneDecimal.format(value);

/** Singulier ou pluriel, sans le nombre : pluralize(2, 'voisin', 'voisins') → « voisins » */
export const pluralize = (count: number, one: string, many: string) => (count > 1 ? many : one);

// ─── Textes ───

/** « Monique D. » : jamais le nom complet devant les autres membres. */
export function displayName(user: { firstName: string; lastName: string }): string {
  return `${user.firstName} ${user.lastName.charAt(0).toUpperCase()}.`;
}

/** Coupe un texte trop long et ajoute « … ». */
export function excerpt(text: string, max = 160): string {
  return text.length <= max ? text : `${text.slice(0, max).trimEnd()}…`;
}

/** « 06 12 34 56 78 » → lien « tel:0612345678 » */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
