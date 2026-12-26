// Listes et réglages du site : rôles, catégories, statuts, durées, tailles max.
// Ajouter une catégorie, un créneau ou un libellé = modifier ce fichier.

// ─── Site ───

export const APP_NAME = "Proxi'Clic";
export const APP_TAGLINE = "L'informatique à domicile";

/** Fin d'e-mail des comptes fictifs (données de démonstration). */
export const DEMO_EMAIL_DOMAIN = '@example.fr';

// ─── Rôles ───

// client = demandeur (a besoin d'aide), helper = aidant (vient aider).
export const ROLES = ['client', 'helper'] as const;
export type Role = (typeof ROLES)[number];

/** Texte des choix à l'inscription. */
export const ROLE_LABELS: Record<Role, string> = {
  client: "J'ai besoin d'aide",
  helper: 'Je propose mon aide',
};

/** Nom du rôle affiché sur le site. */
export const ROLE_NAMES: Record<Role, string> = {
  client: 'Demandeur',
  helper: 'Aidant',
};

// ─── Catégories de demande ───

// Les clés sont enregistrées en base : en ajouter, oui ; en renommer, non.
export const CATEGORY_KEYS = [
  'imprimante',
  'wifi',
  'smartphone',
  'ordinateur',
  'tablette',
  'email',
  'tv',
  'securite',
  'demarches',
  'autre',
] as const;
export type Category = (typeof CATEGORY_KEYS)[number];

export const CATEGORIES: Record<Category, { label: string; icon: string }> = {
  imprimante: { label: 'Imprimante', icon: '🖨️' },
  wifi: { label: 'Wi-Fi et Internet', icon: '📶' },
  smartphone: { label: 'Smartphone', icon: '📱' },
  ordinateur: { label: 'Ordinateur', icon: '💻' },
  tablette: { label: 'Tablette', icon: '📲' },
  email: { label: 'E-mails', icon: '✉️' },
  tv: { label: 'Télévision et box', icon: '📺' },
  securite: { label: 'Sécurité et arnaques', icon: '🔒' },
  demarches: { label: 'Démarches en ligne', icon: '🗂️' },
  autre: { label: 'Autre', icon: '💡' },
};

// ─── Statuts d'une demande ───

// open → booked (rendez-vous accepté) → done (visite faite). cancelled = annulée.
export const REQUEST_STATUSES = ['open', 'booked', 'done', 'cancelled'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/** Demande encore en cours. */
export const ACTIVE_REQUEST_STATUSES: RequestStatus[] = ['open', 'booked'];

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  open: 'En attente d’un aidant',
  booked: 'Rendez-vous fixé',
  done: 'Terminée',
  cancelled: 'Annulée',
};

// ─── Statuts d'un rendez-vous ───

// pending (proposé) → confirmed (accepté) → completed (visite faite). declined = refusé, cancelled = annulé.
export const BOOKING_STATUSES = ['pending', 'confirmed', 'completed', 'declined', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

/** Rendez-vous encore en cours. */
export const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ['pending', 'confirmed'];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'En attente de réponse',
  confirmed: 'Confirmé',
  completed: 'Effectué',
  declined: 'Refusé',
  cancelled: 'Annulé',
};

// ─── Choix de la fenêtre « Proposer un rendez-vous » ───

/** Durées possibles, en minutes. */
export const DURATIONS = [30, 60, 90, 120] as const;

export const DURATION_LABELS: Record<(typeof DURATIONS)[number], string> = {
  30: '30 minutes',
  60: '1 heure',
  90: '1 h 30',
  120: '2 heures',
};

export const TIME_SLOTS = {
  Matin: ['09:00', '10:00', '11:00', '12:00'],
  'Après-midi': ['14:00', '15:00', '16:00', '17:00'],
  Soir: ['18:00', '19:00'],
} as const;

// ─── Signalements ───

// Clés enregistrées en base ET dans l'adresse de la page (/signaler/profil/12) : ne pas renommer.
export const REPORT_TYPES = ['profil', 'discussion', 'avis', 'demande'] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

export const REPORT_TYPE_LABELS: Record<ReportType, string> = {
  profil: 'Profil',
  discussion: 'Discussion',
  avis: 'Avis',
  demande: 'Demande',
};

// Clés enregistrées en base : en ajouter, oui ; en renommer, non.
export const REPORT_REASON_KEYS = ['arnaque', 'insultes', 'harcelement', 'danger', 'faux', 'autre'] as const;
export type ReportReason = (typeof REPORT_REASON_KEYS)[number];

export const REPORT_REASONS: Record<ReportReason, string> = {
  arnaque: 'Arnaque ou demande d’argent',
  insultes: 'Insultes ou propos choquants',
  harcelement: 'Harcèlement',
  danger: 'Je ne me sens pas en sécurité',
  faux: 'Faux profil ou faux avis',
  autre: 'Autre raison',
};

/** Signaler une discussion transmet à l'administrateur ses X derniers messages, pas tout. */
export const REPORT_MESSAGES_SHOWN = 30;

// ─── Longueur max des textes ───

/** Nombre de caractères max. Sert au formulaire (maxLength) ET au contrôle du serveur. */
export const TEXT_MAX = {
  title: 100,
  description: 1500,
  availability: 200,
  address: 200,
  bio: 500,
  skills: 200,
  bookingNote: 1000,
  message: 2000,
  comment: 600,
  reply: 600,
  reportDetails: 1000,
  assistantQuestion: 600,
} as const;

// ─── Photos d'un avis ───

export const REVIEW_PHOTO_MAX_COUNT = 3;
/** Poids max d'une photo, en octets, une fois réduite par le navigateur. */
export const REVIEW_PHOTO_MAX_BYTES = 900_000;
/** Plus grand côté, en pixels, une fois réduite par le navigateur. */
export const REVIEW_PHOTO_MAX_SIDE = 1600;
