// Petites étiquettes colorées : statut, catégorie, grade.
import {
  BOOKING_STATUS_LABELS,
  CATEGORIES,
  REQUEST_STATUS_LABELS,
  type BookingStatus,
  type Category,
  type RequestStatus,
} from '@/lib/constants';

// ─── Couleurs ───

const TONES = {
  ok: 'bg-ok-bg text-ok-ink',
  warn: 'bg-warn-bg text-warn-ink',
  mute: 'bg-mute-bg text-mute-ink',
  brand: 'bg-brand-100 text-brand-900',
};
type Tone = keyof typeof TONES;

const REQUEST_TONE: Record<RequestStatus, Tone> = {
  open: 'warn',
  booked: 'ok',
  done: 'mute',
  cancelled: 'mute',
};

const BOOKING_TONE: Record<BookingStatus, Tone> = {
  pending: 'warn',
  confirmed: 'ok',
  completed: 'mute',
  declined: 'mute',
  cancelled: 'mute',
};

// ─── Étiquettes ───

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <span className={`badge ${TONES[REQUEST_TONE[status]]}`}>{REQUEST_STATUS_LABELS[status]}</span>;
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return <span className={`badge ${TONES[BOOKING_TONE[status]]}`}>{BOOKING_STATUS_LABELS[status]}</span>;
}

export function CategoryBadge({ category }: { category: Category }) {
  const { icon, label } = CATEGORIES[category];
  return <IconBadge icon={icon}>{label}</IconBadge>;
}

/** Grade d'un aidant (lib/grades.ts). */
export function GradeBadge({ grade }: { grade: { name: string; icon: string } }) {
  return <IconBadge icon={grade.icon}>{grade.name}</IconBadge>;
}

function IconBadge({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <span className={`badge ${TONES.brand}`}>
      <span aria-hidden="true">{icon}</span>
      {children}
    </span>
  );
}
