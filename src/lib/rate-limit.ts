// Anti-abus : compte les essais de chacun et bloque au-delà d'une limite.
// Les compteurs sont en base (table rate_limits) : ça marche même avec plusieurs serveurs.
import { eq, lt, sql } from 'drizzle-orm';
import { db } from '@/db';
import { rateLimits } from '@/db/schema';
import { DAY, HOUR, MINUTE } from './time';

/** Toutes les limites du site. Trop strict ? Trop souple ? C'est ici. */
const LIMITS = {
  // Connexion et comptes
  register: { max: 10, per: HOUR }, // par IP
  'login-ip': { max: 50, per: HOUR }, // par IP, tous comptes confondus. Seuls les échecs comptent
  login: { max: 5, per: 15 * MINUTE }, // par e-mail + IP
  'login-account': { max: 20, per: HOUR }, // par e-mail, toutes IP confondues
  forgot: { max: 10, per: HOUR }, // par IP
  'forgot-account': { max: 3, per: HOUR }, // par e-mail
  reset: { max: 10, per: HOUR }, // par IP
  'verify-resend': { max: 3, per: HOUR }, // par membre
  password: { max: 5, per: 15 * MINUTE }, // par membre
  delete: { max: 5, per: 15 * MINUTE }, // par membre

  // Entraide (par membre)
  request: { max: 10, per: DAY },
  booking: { max: 20, per: DAY },
  message: { max: 30, per: MINUTE },
  review: { max: 10, per: DAY },
  reply: { max: 20, per: DAY },
  report: { max: 10, per: DAY },

  // E-mails de notification
  'notice-email': { max: 20, per: DAY }, // par membre qui reçoit
  // Tout le site. Brevo gratuit = 300 par jour : on en garde pour les inscriptions et les mots de passe.
  'notice-email-site': { max: Number(process.env.NOTICE_DAILY_LIMIT) || 200, per: DAY },

  // Assistant
  assistant: { max: 20, per: 10 * MINUTE }, // par IP
  'assistant-ai': { max: Number(process.env.GROQ_DAILY_LIMIT) || 500, per: DAY }, // tout le site
};
type LimitName = keyof typeof LIMITS;

const keyFor = (name: LimitName, who: string | number) => `${name}:${who}`;

/** Compte un essai. `allowed: false` = limite dépassée, réessayer dans `retryAfterMin` minutes. */
export async function rateLimit(
  name: LimitName,
  who: string | number,
): Promise<{ allowed: boolean; retryAfterMin: number }> {
  const { max, per } = LIMITS[name];
  const now = Date.now();
  const resetAt = now + per;

  // Une seule requête SQL : deux essais au même instant sont bien comptés deux fois.
  // Délai écoulé → on repart de 1. Sinon → on ajoute 1.
  const expired = sql`${rateLimits.resetAt} <= ${now}`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key: keyFor(name, who), count: 1, resetAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        resetAt: sql`case when ${expired} then ${resetAt} else ${rateLimits.resetAt} end`,
      },
    })
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });

  // Ménage des vieux compteurs, de temps en temps (1 fois sur 50).
  if (Math.random() < 0.02) await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));

  if (row.count <= max) return { allowed: true, retryAfterMin: 0 };
  return { allowed: false, retryAfterMin: Math.max(1, Math.ceil((row.resetAt - now) / MINUTE)) };
}

/** Rend un essai (ex. : la connexion a réussi, elle ne doit pas compter). */
export async function giveBackTry(name: LimitName, who: string | number): Promise<void> {
  await db
    .update(rateLimits)
    .set({ count: sql`max(${rateLimits.count} - 1, 0)` })
    .where(eq(rateLimits.key, keyFor(name, who)));
}

/** Remet un compteur à zéro (ex. : après une connexion réussie). */
export async function resetRateLimit(name: LimitName, who: string | number): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, keyFor(name, who)));
}

/** Compteurs liés à une adresse e-mail (à effacer avec le compte). */
export const rateLimitsOfEmail = (email: string) => {
  // « login » contient aussi l'IP : on compare le début, sans LIKE (un « _ » dans l'e-mail toucherait d'autres gens).
  const loginPrefix = `${keyFor('login', email)}:`;
  return sql`(${rateLimits.key} in (${keyFor('login-account', email)}, ${keyFor('forgot-account', email)})
    or substr(${rateLimits.key}, 1, ${loginPrefix.length}) = ${loginPrefix})`;
};
