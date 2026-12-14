import { APP_NAME } from './constants';

/**
 * Envoi des e-mails du site (confirmation d'adresse, mot de passe oublié) par l'API de Brevo,
 * service français hébergé dans l'Union européenne.
 *
 * Variables : BREVO_API_KEY, EMAIL_FROM (adresse d'expédition validée chez Brevo), EMAIL_FROM_NAME (facultatif).
 * Sans clé, l'e-mail n'est pas envoyé : son contenu est écrit dans les journaux du serveur (pratique en local).
 */

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

export type Email = { to: string; subject: string; text: string };

export const emailConfigured = () => !!process.env.BREVO_API_KEY?.trim() && !!process.env.EMAIL_FROM?.trim();

export async function sendEmail({ to, subject, text }: Email): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    if (process.env.NODE_ENV === 'production') {
      console.error(`E-mail non envoyé (BREVO_API_KEY ou EMAIL_FROM manquant) : « ${subject} »`);
    } else {
      console.info(`\n--- E-mail (non envoyé, BREVO_API_KEY absent) ---\nÀ : ${to}\nObjet : ${subject}\n\n${text}\n---\n`);
    }
    return false;
  }

  try {
    const response = await fetch(BREVO_URL, {
      method: 'POST',
      headers: { 'api-key': apiKey, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { email: from, name: process.env.EMAIL_FROM_NAME?.trim() || APP_NAME },
        to: [{ email: to }],
        subject,
        textContent: text,
        // Pas de suivi des ouvertures ni des clics : rien à déclarer de plus dans la politique de confidentialité.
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
