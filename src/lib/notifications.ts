// E-mails qui préviennent un membre : proposition, réponse, annulation, message, signalement.
// Ils partent APRÈS la réponse du site (after) : personne n'attend, et un envoi raté ne bloque rien.
// Jamais d'adresse ni de texte de message dedans : seulement « il se passe quelque chose », et un lien.
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import { after } from 'next/server';
import { db } from '@/db';
import { messages, users, type Booking, type Request } from '@/db/schema';
import { adminEmails, type SessionUser } from './auth';
import {
  ACTIVE_REQUEST_STATUSES,
  APP_NAME,
  REPORT_REASONS,
  REPORT_TYPE_LABELS,
  type ReportReason,
  type ReportType,
  type Role,
} from './constants';
import { canEmail, sendEmail } from './email';
import { displayName, formatDateTime } from './format';
import { appUrl } from './http';
import { SIMPLE_HOME, usesSimpleView } from './navigation';
import { rateLimit } from './rate-limit';

type BookingInfo = Pick<Booking, 'scheduledAt' | 'status'> & {
  helper: SessionUser;
  request: Pick<Request, 'id' | 'title'> & { client: SessionUser };
};

/** Le chat ouvert lit les nouveaux messages toutes les 3 s : après 5 s, « pas lu » = pas devant l'écran. */
const READ_DELAY_MS = 5000;

// ─── Envoi ───

type Notice = {
  to: SessionUser;
  subject: string;
  text: string;
  /** Phrase avant le lien. */
  invite: string;
  /** Page à ouvrir. En affichage simplifié : toujours /mon-espace. */
  path: string;
};

const later = (job: () => Promise<unknown>) =>
  after(() => job().catch((error) => console.error('E-mail de notification :', error)));

async function send({ to, subject, text, invite, path }: Notice): Promise<void> {
  if (to.blockedAt || !to.emailVerifiedAt) return;
  // En ligne : rien ne peut partir, on s'arrête. En local : l'e-mail s'affiche dans le terminal.
  if (!canEmail(to.email) && process.env.NODE_ENV === 'production') return;
  if (!(await rateLimit('notice-email', to.id)).allowed) return;
  if (!(await rateLimit('notice-email-site', 'tous')).allowed) {
    console.warn('E-mail de notification : plafond du jour atteint (NOTICE_DAILY_LIMIT).');
    return;
  }

  await sendEmail({
    to: to.email,
    subject: `${subject} – ${APP_NAME}`,
    text: `Bonjour ${to.firstName},

${text}

${invite} :
${await appUrl()}${usesSimpleView(to) ? SIMPLE_HOME : path}

Ne répondez pas à cet e-mail : personne ne recevrait votre réponse.

L'équipe ${APP_NAME}`,
  });
}

// ─── Rendez-vous ───

/** Un aidant propose un rendez-vous → le demandeur. */
export function emailProposal({ helper, request, scheduledAt }: BookingInfo) {
  const name = displayName(helper);
  later(() =>
    send({
      to: request.client,
      subject: `${name} propose de venir vous aider`,
      text: `${name} peut venir le ${formatDateTime(scheduledAt)}, pour votre demande « ${request.title} ».`,
      invite: 'Pour accepter ou refuser, ouvrez cette page',
      path: `/demandes/${request.id}`,
    }),
  );
}

/** Le demandeur accepte → l'aidant. */
export function emailConfirmed({ helper, request, scheduledAt }: BookingInfo) {
  const when = formatDateTime(scheduledAt);
  later(() =>
    send({
      to: helper,
      subject: `Rendez-vous confirmé : ${when}`,
      text: `${displayName(request.client)} a accepté votre proposition pour « ${request.title} ». Rendez-vous le ${when}.`,
      invite: 'L’adresse est sur cette page',
      path: '/rendez-vous',
    }),
  );
}

/** Le demandeur refuse, ou choisit quelqu'un d'autre → les aidants non retenus. */
export function emailDeclined(bookings: BookingInfo[]) {
  later(() =>
    Promise.all(
      bookings.map(({ helper, request, scheduledAt }) =>
        send({
          to: helper,
          subject: 'Votre proposition n’a pas été retenue',
          text: `Votre proposition du ${formatDateTime(scheduledAt)} pour « ${request.title} » n’a pas été retenue. Merci de l’avoir faite !`,
          invite: 'D’autres voisins ont besoin d’aide',
          path: '/demandes',
        }),
      ),
    ),
  );
}

/**
 * Rendez-vous ou propositions annulés → l'autre membre. `by` : de quel côté vient l'annulation.
 * `bookings` : tels qu'ils étaient AVANT l'annulation (confirmé ou en attente, le texte change).
 */
export function emailCancelled(bookings: BookingInfo[], by: Role) {
  const upcoming = bookings.filter((booking) => booking.scheduledAt.getTime() > Date.now());
  if (upcoming.length === 0) return;
  later(() => Promise.all(upcoming.map((booking) => send(cancelledNotice(booking, by)))));
}

function cancelledNotice({ helper, request, scheduledAt, status }: BookingInfo, by: Role): Notice {
  const when = formatDateTime(scheduledAt);
  const confirmed = status === 'confirmed';

  if (by === 'helper') {
    return {
      to: request.client,
      subject: confirmed ? `Rendez-vous annulé : ${when}` : `${displayName(helper)} a retiré sa proposition`,
      text: `${confirmed ? `Votre rendez-vous du ${when} avec ${displayName(helper)} est annulé.` : `${displayName(helper)} ne propose plus de venir le ${when}.`} Votre demande « ${request.title} » reste visible : un autre voisin peut vous aider.`,
      invite: 'Pour voir votre demande, ouvrez cette page',
      path: `/demandes/${request.id}`,
    };
  }
  return {
    to: helper,
    subject: confirmed ? `Rendez-vous annulé : ${when}` : 'Votre proposition est annulée',
    text: confirmed
      ? `Votre rendez-vous du ${when} avec ${displayName(request.client)}, pour « ${request.title} », est annulé. Ne vous déplacez pas.`
      : `La demande « ${request.title} » n’est plus disponible. Votre proposition du ${when} est annulée.`,
    invite: confirmed ? 'Pour voir vos rendez-vous, ouvrez cette page' : 'D’autres voisins ont besoin d’aide',
    path: confirmed ? '/rendez-vous' : '/demandes',
  };
}

// ─── Messages ───

type ConversationInfo = {
  id: number;
  client: SessionUser;
  helper: SessionUser;
  request: Pick<Request, 'title' | 'status'>;
};

/** Nouveau message → l'autre membre. Un seul e-mail par discussion tant qu'il n'est pas venu lire. */
export function emailNewMessage(conversation: ConversationInfo, message: { id: number; senderId: number }) {
  const { client, helper, request } = conversation;
  const [sender, to] = message.senderId === client.id ? [client, helper] : [helper, client];
  // L'affichage simplifié cache les discussions des demandes finies : rien à lire, donc pas d'e-mail.
  if (usesSimpleView(to) && !ACTIVE_REQUEST_STATUSES.includes(request.status)) return;

  later(async () => {
    await new Promise((resolve) => setTimeout(resolve, READ_DELAY_MS));
    const firstUnread = await db.query.messages.findFirst({
      where: and(
        eq(messages.conversationId, conversation.id),
        eq(messages.senderId, sender.id),
        isNull(messages.readAt),
      ),
      orderBy: asc(messages.id),
      columns: { id: true },
    });
    // Déjà lu, ou déjà prévenu pour un message d'avant.
    if (firstUnread?.id !== message.id) return;

    await send({
      to,
      subject: `${displayName(sender)} vous a écrit`,
      text: `${displayName(sender)} vous a envoyé un message, à propos de « ${request.title} ».`,
      invite: 'Pour le lire et répondre, ouvrez cette page',
      path: `/messages/${conversation.id}`,
    });
  });
}

// ─── Signalements ───

/** Nouveau signalement → les administrateurs, sauf celui qui est mis en cause. */
export function emailNewReport(report: { type: ReportType; reason: ReportReason; reportedId: number }) {
  later(async () => {
    const admins = await db.query.users.findMany({ where: inArray(users.email, adminEmails()) });
    await Promise.all(
      admins
        .filter((admin) => admin.id !== report.reportedId)
        .map((admin) =>
          send({
            to: admin,
            subject: 'Nouveau signalement à traiter',
            text: `Raison : ${REPORT_REASONS[report.reason]}.\nConcerne : ${REPORT_TYPE_LABELS[report.type].toLowerCase()}.`,
            invite: 'Pour le traiter, ouvrez cette page',
            path: '/admin',
          }),
        ),
    );
  });
}
