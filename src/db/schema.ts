// Tables de la base.
// Modifier une table : 1. changer ce fichier  2. npm run db:generate  3. npm run db:migrate
import { relations } from 'drizzle-orm';
import { blob, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import {
  BOOKING_STATUSES,
  CATEGORY_KEYS,
  REPORT_REASON_KEYS,
  REPORT_TYPES,
  REQUEST_STATUSES,
  ROLES,
} from '../lib/constants';

// ─── Colonnes qui reviennent partout ───

const id = () => integer('id').primaryKey({ autoIncrement: true });
const date = (name: string) => integer(name, { mode: 'timestamp_ms' });
const createdAt = () =>
  date('created_at')
    .notNull()
    .$defaultFn(() => new Date());

// ─── Membres ───

export const users = sqliteTable('users', {
  id: id(),

  // Connexion
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ROLES }).notNull(),
  /** +1 → tous les appareils sont déconnectés (mot de passe changé, compte suspendu…). */
  sessionVersion: integer('session_version').notNull().default(0),

  // Identité
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  phone: text('phone'),
  /** AAAA-MM-JJ. Jamais montrée aux autres. */
  birthDate: text('birth_date'),

  // Lieu
  neighborhood: text('neighborhood').notNull(),
  city: text('city').notNull(),
  /** Code INSEE : c'est lui qui rapproche demandeurs et aidants, pas le nom de la ville. */
  cityCode: text('city_code'),
  postalCode: text('postal_code').notNull(),
  /** Demandeurs seulement. Qui la voit : lib/address.ts. */
  address: text('address'),

  // Profil
  bio: text('bio'),
  /** Aidants seulement. */
  skills: text('skills'),
  /** Demandeurs seulement : tout sur une page (/mon-espace). Choisi selon l'âge, modifiable ensuite. */
  simpleView: integer('simple_view', { mode: 'boolean' }).notNull().default(false),

  // Vie du compte
  /** Sert à effacer les comptes inactifs (lib/purge.ts). */
  lastLoginAt: date('last_login_at'),
  /** Preuve que les CGU ont été acceptées. */
  termsAcceptedAt: date('terms_accepted_at'),
  /** Vide = e-mail pas confirmé → ne peut ni demander, ni proposer. */
  emailVerifiedAt: date('email_verified_at'),
  /** Rempli = compte suspendu par un admin. */
  blockedAt: date('blocked_at'),
  createdAt: createdAt(),
});

// ─── Liens envoyés par e-mail (lib/tokens.ts) ───

const AUTH_TOKEN_PURPOSES = ['verify-email', 'reset-password'] as const;
export type AuthTokenPurpose = (typeof AUTH_TOKEN_PURPOSES)[number];

export const authTokens = sqliteTable(
  'auth_tokens',
  {
    id: id(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    purpose: text('purpose', { enum: AUTH_TOKEN_PURPOSES }).notNull(),
    /** Empreinte du jeton, jamais le jeton lui-même. */
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: date('expires_at').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('auth_tokens_user_idx').on(t.userId)],
);

// ─── Compteurs anti-abus (lib/rate-limit.ts) ───

export const rateLimits = sqliteTable('rate_limits', {
  /** Exemple : « booking:12 » = propositions du membre n° 12. */
  key: text('key').primaryKey(),
  count: integer('count').notNull(),
  /** Heure de remise à zéro, en millisecondes. */
  resetAt: integer('reset_at').notNull(),
});

// ─── Demandes d'aide ───

export const requests = sqliteTable(
  'requests',
  {
    id: id(),
    clientId: integer('client_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    category: text('category', { enum: CATEGORY_KEYS }).notNull(),
    availability: text('availability'),
    // Lieu recopié du profil du demandeur.
    neighborhood: text('neighborhood').notNull(),
    city: text('city').notNull(),
    cityCode: text('city_code'),
    status: text('status', { enum: REQUEST_STATUSES }).notNull().default('open'),
    createdAt: createdAt(),
  },
  (t) => [index('requests_status_idx').on(t.status), index('requests_client_idx').on(t.clientId)],
);

// ─── Rendez-vous (proposés par un aidant pour une demande) ───

export const bookings = sqliteTable(
  'bookings',
  {
    id: id(),
    requestId: integer('request_id')
      .notNull()
      .references(() => requests.id, { onDelete: 'cascade' }),
    helperId: integer('helper_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    scheduledAt: date('scheduled_at').notNull(),
    durationMin: integer('duration_min').notNull().default(60),
    note: text('note'),
    status: text('status', { enum: BOOKING_STATUSES }).notNull().default('pending'),
    createdAt: createdAt(),
  },
  (t) => [index('bookings_request_idx').on(t.requestId), index('bookings_helper_idx').on(t.helperId)],
);

// ─── Messagerie ───

/** Une seule conversation par demande et par aidant. */
export const conversations = sqliteTable(
  'conversations',
  {
    id: id(),
    requestId: integer('request_id')
      .notNull()
      .references(() => requests.id, { onDelete: 'cascade' }),
    clientId: integer('client_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    helperId: integer('helper_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('conversations_request_helper_idx').on(t.requestId, t.helperId),
    index('conversations_client_idx').on(t.clientId),
    index('conversations_helper_idx').on(t.helperId),
  ],
);

export const messages = sqliteTable(
  'messages',
  {
    id: id(),
    conversationId: integer('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: integer('sender_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    /** Vide = pas encore lu. */
    readAt: date('read_at'),
    createdAt: createdAt(),
  },
  (t) => [index('messages_conversation_idx').on(t.conversationId)],
);

// ─── Avis ───

/** Un seul avis par rendez-vous, laissé par le demandeur. */
export const reviews = sqliteTable(
  'reviews',
  {
    id: id(),
    bookingId: integer('booking_id')
      .notNull()
      .unique()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    authorId: integer('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    helperId: integer('helper_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull(),
    comment: text('comment'),
    /** Compliments : « patient,ponctuel » (lib/review-tags.ts). */
    tags: text('tags'),
    /** Réponse publique de l'aidant. */
    reply: text('reply'),
    repliedAt: date('replied_at'),
    createdAt: createdAt(),
  },
  (t) => [index('reviews_helper_idx').on(t.helperId)],
);

/** Photos des avis. `data` est lourd : ne jamais le lire dans une liste, seulement dans /api/photos/[id]. */
export const reviewPhotos = sqliteTable(
  'review_photos',
  {
    id: id(),
    reviewId: integer('review_id')
      .notNull()
      .references(() => reviews.id, { onDelete: 'cascade' }),
    mime: text('mime').notNull(),
    data: blob('data', { mode: 'buffer' }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('review_photos_review_idx').on(t.reviewId)],
);

// ─── Signalements ───

/** Envoyés par les membres, lus dans /admin. */
export const reports = sqliteTable(
  'reports',
  {
    id: id(),
    reporterId: integer('reporter_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Membre mis en cause. */
    reportedId: integer('reported_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** Quoi, et son numéro. Exemple : « avis » n° 12. */
    type: text('type', { enum: REPORT_TYPES }).notNull(),
    targetId: integer('target_id').notNull(),
    reason: text('reason', { enum: REPORT_REASON_KEYS }).notNull(),
    details: text('details'),
    /** Copie du contenu au moment du signalement : reste lisible même s'il est modifié après. */
    content: text('content').notNull(),
    /** Vide = à traiter. */
    handledAt: date('handled_at'),
    createdAt: createdAt(),
  },
  (t) => [
    index('reports_handled_idx').on(t.handledAt),
    index('reports_reporter_idx').on(t.reporterId),
    index('reports_reported_idx').on(t.reportedId),
  ],
);

// ─── Liens entre les tables (permet `with: { helper: true }` dans les requêtes) ───

export const requestsRelations = relations(requests, ({ one, many }) => ({
  client: one(users, { fields: [requests.clientId], references: [users.id] }),
  bookings: many(bookings),
  conversations: many(conversations),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  request: one(requests, { fields: [bookings.requestId], references: [requests.id] }),
  helper: one(users, { fields: [bookings.helperId], references: [users.id] }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  request: one(requests, { fields: [conversations.requestId], references: [requests.id] }),
  client: one(users, { fields: [conversations.clientId], references: [users.id] }),
  helper: one(users, { fields: [conversations.helperId], references: [users.id] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
}));

export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  booking: one(bookings, { fields: [reviews.bookingId], references: [bookings.id] }),
  author: one(users, { fields: [reviews.authorId], references: [users.id] }),
  helper: one(users, { fields: [reviews.helperId], references: [users.id] }),
  photos: many(reviewPhotos),
}));

export const reviewPhotosRelations = relations(reviewPhotos, ({ one }) => ({
  review: one(reviews, { fields: [reviewPhotos.reviewId], references: [reviews.id] }),
}));

export const reportsRelations = relations(reports, ({ one }) => ({
  reporter: one(users, { fields: [reports.reporterId], references: [users.id] }),
  reported: one(users, { fields: [reports.reportedId], references: [users.id] }),
}));

// ─── Types d'une ligne ───

export type User = typeof users.$inferSelect;
export type Request = typeof requests.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type ReviewPhoto = typeof reviewPhotos.$inferSelect;
