// Écrit les données de démonstration en base. ⚠ Efface tout avant.
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { notLike } from 'drizzle-orm';
import { db } from '../../src/db';
import {
  bookings,
  conversations,
  messages,
  reports,
  requests,
  reviewPhotos,
  reviews,
  users,
} from '../../src/db/schema';
import { simpleViewForAge } from '../../src/lib/age';
import { DEMO_EMAIL_DOMAIN } from '../../src/lib/constants';
import { hashPassword } from '../../src/lib/password';
import { DAY, HOUR, MINUTE } from '../../src/lib/time';
import { ago, DEMO_CITY, MEMBERS, REQUESTS, type DemoProposal, type DemoRequest } from './data';
import { REVIEW_EXTRAS } from './review-extras';

/** Reconnaît un compte fictif : son e-mail finit par @example.fr. */
export const DEMO_EMAILS = `%${DEMO_EMAIL_DOMAIN}`;

/** L'aidant répond à l'avis 5 heures après. */
export const replyDate = (reviewDate: Date) => new Date(reviewDate.getTime() + 5 * HOUR);

/** Mot de passe commun aux comptes fictifs : SEED_PASSWORD, sinon tiré au hasard. */
export function demoPassword(): string {
  const password = process.env.SEED_PASSWORD?.trim() || `Demo-${randomBytes(15).toString('base64url')}-1`;
  if (password.length < 12) throw new Error('SEED_PASSWORD doit contenir au moins 12 caractères.');
  return password;
}

/** Numéro en base de chaque membre fictif (« monique » → 1). */
type MemberIds = Map<string, number>;

export async function insertDemoData(password: string) {
  await refuseIfRealMember();
  await emptyDatabase();
  const ids = await insertMembers(password);
  for (const request of REQUESTS) await insertRequest(request, ids);
}

// ─── Avant ───

/** Sécurité : un seul vrai membre inscrit → on arrête, pour ne jamais effacer le vrai site. */
async function refuseIfRealMember() {
  const real = await db.query.users.findFirst({ where: notLike(users.email, DEMO_EMAILS), columns: { id: true } });
  if (real) throw new Error('La base contient de vrais membres : le seed est refusé (il effacerait tout).');
}

async function emptyDatabase() {
  // Ordre important : d'abord ce qui dépend des autres.
  for (const table of [reports, reviewPhotos, reviews, messages, conversations, bookings, requests, users]) {
    await db.delete(table);
  }
}

// ─── Membres ───

async function insertMembers(password: string): Promise<MemberIds> {
  const passwordHash = await hashPassword(password);
  const ids: MemberIds = new Map();

  for (const [index, { key, ...member }] of MEMBERS.entries()) {
    // Inscrits l'un après l'autre, tous les 4 jours. E-mail déjà confirmé.
    const joinedAt = ago((60 - index * 4) * DAY);
    const [row] = await db
      .insert(users)
      .values({
        ...member,
        email: demoEmail(member),
        passwordHash,
        city: DEMO_CITY.name,
        cityCode: DEMO_CITY.code,
        simpleView: simpleViewForAge(member.role, member.birthDate),
        termsAcceptedAt: new Date(),
        emailVerifiedAt: joinedAt,
        lastLoginAt: new Date(),
        createdAt: joinedAt,
      })
      .returning({ id: users.id });
    ids.set(key, row.id);
  }
  return ids;
}

/** « Inès Benali » → ines.benali@example.fr */
const demoEmail = ({ firstName, lastName }: { firstName: string; lastName: string }) =>
  `${firstName}.${lastName}${DEMO_EMAIL_DOMAIN}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

// ─── Demandes, rendez-vous, avis, messages ───

async function insertRequest(request: DemoRequest, ids: MemberIds) {
  const { client, proposals = [], ...values } = request;
  const { neighborhood } = MEMBERS.find((member) => member.key === client)!;
  const [{ id: requestId }] = await db
    .insert(requests)
    .values({
      ...values,
      clientId: ids.get(client)!,
      neighborhood,
      city: DEMO_CITY.name,
      cityCode: DEMO_CITY.code,
    })
    .returning({ id: requests.id });

  for (const proposal of proposals) {
    const people = { clientId: ids.get(client)!, helperId: ids.get(proposal.helper)! };
    const [booking] = await db
      .insert(bookings)
      .values({
        requestId,
        helperId: people.helperId,
        scheduledAt: proposal.at,
        durationMin: proposal.durationMin,
        status: proposal.status,
        createdAt: proposal.createdAt,
      })
      .returning({ id: bookings.id });

    await insertReview(proposal, booking.id, people, request.title);
    await insertMessages(proposal, requestId, people, ids);
  }
}

type People = { clientId: number; helperId: number };

async function insertReview({ review }: DemoProposal, bookingId: number, people: People, title: string) {
  if (!review) return;
  const { tags, reply, photos } = REVIEW_EXTRAS[title] ?? {};
  const [{ id }] = await db
    .insert(reviews)
    .values({
      bookingId,
      authorId: people.clientId,
      helperId: people.helperId,
      rating: review.rating,
      comment: review.comment,
      tags,
      reply,
      repliedAt: reply ? replyDate(review.at) : null,
      createdAt: review.at,
    })
    .returning({ id: reviews.id });
  await insertPhotos(id, photos, review.at);
}

/** Ajoute à un avis des images de demo/photos/. */
export async function insertPhotos(reviewId: number, names: string[] = [], createdAt: Date) {
  for (const name of names) {
    const data = readFileSync(new URL(`./photos/${name}.jpg`, import.meta.url));
    await db.insert(reviewPhotos).values({ reviewId, mime: 'image/jpeg', data, createdAt });
  }
}

async function insertMessages(proposal: DemoProposal, requestId: number, people: People, ids: MemberIds) {
  if (proposal.messages.length === 0) return;
  const [{ id: conversationId }] = await db
    .insert(conversations)
    .values({ requestId, ...people, createdAt: proposal.createdAt })
    .returning({ id: conversations.id });

  for (const message of proposal.messages) {
    await db.insert(messages).values({
      conversationId,
      senderId: ids.get(message.from)!,
      body: message.body,
      createdAt: message.at,
      readAt: message.read ? new Date(message.at.getTime() + 10 * MINUTE) : null,
    });
  }
}
