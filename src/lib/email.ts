// Envoi des e-mails par Brevo (service français). Réglages : BREVO_API_KEY, EMAIL_FROM, EMAIL_FROM_NAME.
// Sans clé : rien ne part. En local, l'e-mail s'affiche dans le terminal.
import { APP_NAME, DEMO_EMAIL_DOMAIN } from './constants';

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

type Email = { to: string; subject: string; text: string };

const apiKey = () => process.env.BREVO_API_KEY?.trim();
const from = () => process.env.EMAIL_FROM?.trim();

/**
 * Un e-mail peut-il partir vers cette adresse ? Il faut Brevo, et pas un compte fictif :
 * son adresse n'existe pas, et trop d'envois ratés nous feraient classer en indésirables.
 */
export const canEmail = (to: string) => !!apiKey() && !!from() && !to.endsWith(DEMO_EMAIL_DOMAIN);

/** Envoie un e-mail. Renvoie false si ça rate (l'erreur est dans les journaux, le site continue). */
export async function sendEmail({ to, subject, text }: Email): Promise<boolean> {
  if (!canEmail(to)) {
    logUnsent({ to, subject, text });
    return false;
  }

  try {
    const response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: { 'api-key': apiKey()!, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: from(), name: process.env.EMAIL_FROM_NAME?.trim() || APP_NAME },
        to: [{ email: to }],
        subject,
        textContent: text,
        // Étiquette visible dans Brevo, rien de plus : ni suivi d'ouverture, ni suivi de clic.
        headers: { 'X-Mailin-Tag': 'transactionnel' },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error('E-mail : réponse Brevo', response.status, (await response.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (error) {
    console.error('E-mail : Brevo injoignable', error);
    return false;
  }
}

/** Pas de Brevo, ou compte fictif. En production : jamais le contenu dans les journaux (il contient un lien secret). */
function logUnsent({ to, subject, text }: Email) {
  if (process.env.NODE_ENV === 'production') {
    console.error(`E-mail non envoyé (BREVO_API_KEY ou EMAIL_FROM manquant, ou compte fictif) : « ${subject} »`);
  } else {
    console.info(
      `\n--- E-mail (non envoyé : Brevo pas réglé, ou compte fictif) ---\nÀ : ${to}\nObjet : ${subject}\n\n${text}\n---\n`,
    );
  }
}
