// Signalements : retrouve ce qui est signalé, vérifie que le membre a le droit de le voir, en fait une copie.
import { count, desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { messages, reports, requests, reviews } from '@/db/schema';
import type { SessionUser } from './auth';
import { REPORT_MESSAGES_SHOWN, type ReportType } from './constants';
import { findConversationFor } from './conversations';
import { displayName, formatShort } from './format';
import { SIMPLE_HOME, usesSimpleView } from './navigation';
import { canViewRequest } from './requests';
import { helperProfile } from './stats';

export type ReportTarget = {
  /** Membre mis en cause. */
  reportedId: number;
  /** Suite de « Signaler … ». */
  title: string;
  /** Copie donnée à l'administrateur. */
  content: string;
  /** Page où revenir. */
  back: string;
};

type Finder = (id: number, user: SessionUser) => Promise<ReportTarget | null>;

/** Ce que le membre veut signaler. null = introuvable, ou il n'a pas le droit de le voir. */
export const findReportTarget = (type: ReportType, id: number, user: SessionUser) => FINDERS[type](id, user);

const paragraphs = (...parts: (string | null | false | undefined)[]) => parts.filter(Boolean).join('\n\n');

const FINDERS: Record<ReportType, Finder> = {
  /** Profil d'aidant (public). Pas le sien. */
  profil: async (id, user) => {
    const profile = id === user.id ? null : await helperProfile(id);
    if (!profile) return null;
    const { helper } = profile;
    return {
      reportedId: helper.id,
      title: `le profil de ${displayName(helper)}`,
      content: paragraphs(helper.bio ?? 'Aucune présentation.', helper.skills && `Compétences : ${helper.skills}`),
      back: `/aidants/${helper.id}`,
    };
  },

  /** Discussion : seulement si on y participe. */
  discussion: async (id, user) => {
    const conversation = await findConversationFor(id, user.id);
    if (!conversation) return null;
    const { client, helper } = conversation;
    const other = client.id === user.id ? helper : client;
    const last = await db.query.messages.findMany({
      where: eq(messages.conversationId, id),
      orderBy: desc(messages.id),
      limit: REPORT_MESSAGES_SHOWN,
    });
    const lines = last
      .reverse()
      .map(
        (message) =>
          `${displayName(message.senderId === client.id ? client : helper)}, ${formatShort(message.createdAt)}\n${message.body}`,
      );
    return {
      reportedId: other.id,
      title: `la discussion avec ${displayName(other)}`,
      content: paragraphs(...lines) || 'Aucun message.',
      back: usesSimpleView(user) ? SIMPLE_HOME : `/messages/${id}`,
    };
  },

  /** Avis (public). Mis en cause : son auteur. Si c'est l'auteur qui signale : l'aidant, pour sa réponse. */
  avis: async (id, user) => {
    const review = await db.query.reviews.findFirst({
      where: eq(reviews.id, id),
      with: { author: true, helper: true, photos: { columns: { id: true } } },
    });
    if (!review) return null;
    const { author, helper, photos } = review;
    return {
      reportedId: author.id === user.id ? helper.id : author.id,
      title: `l’avis de ${displayName(author)} sur ${displayName(helper)}`,
      content: paragraphs(
        `Avis de ${displayName(author)} sur ${displayName(helper)}, ${review.rating} sur 5\n${review.comment ?? 'Sans commentaire.'}`,
        photos.length > 0 && `Photos jointes : ${photos.length}`,
        review.reply && `Réponse de ${displayName(helper)}\n${review.reply}`,
      ),
      back: `/aidants/${helper.id}`,
    };
  },

  /** Demande d'aide : seulement si on peut la lire. Pas la sienne. */
  demande: async (id, user) => {
    const request = await db.query.requests.findFirst({
      where: eq(requests.id, id),
      with: { client: true, bookings: { columns: { helperId: true } } },
    });
    if (!request || request.clientId === user.id || !canViewRequest(user, request)) return null;
    return {
      reportedId: request.clientId,
      title: `la demande de ${displayName(request.client)}`,
      content: paragraphs(
        request.title,
        request.description,
        request.availability && `Disponibilités : ${request.availability}`,
      ),
      back: `/demandes/${id}`,
    };
  },
};

/** Signalements à traiter (pastille du menu Administration). */
export async function openReportCount(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(reports).where(isNull(reports.handledAt));
  return row.n;
}
