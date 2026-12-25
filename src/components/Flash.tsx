import { Notice } from './ui';

/** Messages de confirmation affichés après une redirection (paramètre d'URL `?ok=`). */
const MESSAGES: Record<string, string> = {
  bienvenue: 'Bienvenue sur Proxi’Clic ! Votre compte a bien été créé. Un e-mail vient de vous être envoyé pour confirmer votre adresse.',
  'email-verifie': 'Merci ! Votre adresse e-mail est confirmée.',
  'lien-invalide': 'Ce lien n’est plus valable. Il a peut-être déjà servi ou il a expiré.',
  'mot-de-passe-change': 'Votre mot de passe a été changé. Vous êtes connecté.',
  'compte-bloque': 'Ce compte a été suspendu.',
  publiee: 'Votre demande est publiée. Les aidants de votre quartier peuvent maintenant vous répondre.',
  annulee: 'Votre demande a été annulée.',
  proposition: 'Votre proposition a été envoyée. Vous serez prévenu dès qu’elle sera acceptée.',
  confirme: 'Le rendez-vous est confirmé et l’aidant a votre adresse. Vous pouvez échanger par messages pour préparer la visite.',
  annule: 'Le rendez-vous a été annulé.',
  termine: 'Merci ! L’intervention est marquée comme effectuée.',
  refuse: 'Vous avez refusé cette proposition.',
  'vue-simple': 'Vous êtes maintenant en affichage simplifié : tout est réuni sur cette page.',
  'vue-complete': 'Vous êtes maintenant en affichage complet.',
  'compte-supprime': 'Votre compte et toutes vos données ont été supprimés. Merci d’avoir utilisé Proxi’Clic.',
};

export function Flash({ code }: { code?: string }) {
  const message = code ? MESSAGES[code] : undefined;
  if (!message) return null;
  return (
    <div className="mb-6">
      <Notice>{message}</Notice>
    </div>
  );
}
