// Texte des e-mails du compte : confirmation d'adresse et mot de passe oublié.
import { APP_NAME } from './constants';
import { sendEmail } from './email';
import { appUrl } from './http';
import { createAuthToken } from './tokens';

type Recipient = { id: number; email: string; firstName: string };

/** Après l'inscription : lien pour confirmer son adresse. */
export async function sendVerificationEmail(user: Recipient): Promise<boolean> {
  const token = await createAuthToken(user.id, 'verify-email');
  const link = `${await appUrl()}/verifier-email?jeton=${token}`;
  return sendEmail({
    to: user.email,
    subject: `Confirmez votre adresse e-mail – ${APP_NAME}`,
    text: `Bonjour ${user.firstName},

Merci de votre inscription sur ${APP_NAME}.
Pour confirmer votre adresse e-mail, ouvrez ce lien :

${link}

Ce lien est valable 7 jours.
Si vous n'avez pas créé de compte, ignorez simplement ce message.

L'équipe ${APP_NAME}`,
  });
}

/** Mot de passe oublié : lien pour en choisir un nouveau. */
export async function sendPasswordResetEmail(user: Recipient): Promise<boolean> {
  const token = await createAuthToken(user.id, 'reset-password');
  const link = `${await appUrl()}/nouveau-mot-de-passe?jeton=${token}`;
  return sendEmail({
    to: user.email,
    subject: `Choisir un nouveau mot de passe – ${APP_NAME}`,
    text: `Bonjour ${user.firstName},

Vous avez demandé à changer votre mot de passe ${APP_NAME}.
Pour en choisir un nouveau, ouvrez ce lien :

${link}

Ce lien est valable 1 heure et ne peut servir qu'une fois.
Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe ne change pas.

L'équipe ${APP_NAME}`,
  });
}
