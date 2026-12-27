// Fiches de l'assistant « Une question ? » : questions, mots-clés, réponses.
// Ajouter une réponse = ajouter une fiche, avec les mots que les gens tapent vraiment.
// Sans IA : on renvoie la fiche la plus proche. Avec IA : les fiches lui servent de mode d'emploi du site.
import { normalize } from './text';

type KnowledgeEntry = {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  /** Proposée en bouton dans la fenêtre. */
  suggested?: boolean;
};

// ─── Fiches ───

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: 'demander',
    question: 'Comment demander de l’aide ?',
    suggested: true,
    keywords: [
      'demander',
      'aide',
      'publier',
      'probleme',
      'panne',
      'poster',
      'depanner',
      'quelqu un',
      'imprimante',
      'ordinateur',
      'tablette',
      'box',
      'internet',
      'mail',
      'marche plus',
      'fonctionne plus',
      'installer',
      'aider',
    ],
    answer:
      'Sur votre page, appuyez sur « Demander de l’aide ». Choisissez l’appareil concerné, expliquez le problème avec vos mots, puis appuyez sur « Envoyer ma demande ». Les aidants de votre quartier la voient tout de suite et vous proposent un jour pour venir.',
  },
  {
    id: 'proposition',
    question: 'Un voisin m’a fait une proposition, que faire ?',
    suggested: true,
    keywords: [
      'proposition',
      'propose',
      'accepter',
      'accepte',
      'choisir',
      'creneau',
      'date',
      'venir',
      'refuser',
      'refuse',
    ],
    answer:
      'La proposition s’affiche sur votre page, dans le cadre blanc « Un voisin propose de venir », avec le jour, l’heure et la note de l’aidant. Si cela vous convient, appuyez sur « Accepter », indiquez votre adresse, puis « Confirmer le rendez-vous » : les autres propositions pour la même demande sont refusées. Sinon, appuyez sur « Refuser ». Vous pouvez aussi lui écrire avant de décider.',
  },
  {
    id: 'rendez-vous',
    question: 'Où voir mon rendez-vous ?',
    keywords: ['rendez vous', 'rdv', 'quand', 'heure', 'jour', 'visite', 'prevu', 'confirme'],
    answer:
      'Votre rendez-vous confirmé apparaît tout en haut de votre page, dans le grand cadre rouge : le jour, l’heure et le nom de l’aidant. Un bouton permet de l’appeler directement s’il a donné son numéro.',
  },
  {
    id: 'adresse',
    question: 'Comment donner mon adresse à l’aidant ?',
    keywords: [
      'adresse',
      'mon adresse',
      'donner mon adresse',
      'changer mon adresse',
      'rue',
      'etage',
      'interphone',
      'chez moi',
      'habite',
      'domicile',
    ],
    answer:
      'Votre adresse (numéro et rue) vous est demandée quand vous acceptez un rendez-vous. Elle est montrée uniquement à l’aidant que vous avez choisi. Pour la corriger, appuyez sur « Votre adresse » dans le cadre du rendez-vous. Inutile de l’écrire dans les messages.',
  },
  {
    id: 'appeler',
    question: 'Comment appeler l’aidant ?',
    keywords: ['appeler', 'telephone', 'numero', 'joindre', 'contacter', 'portable', 'tel'],
    answer:
      'Une fois le rendez-vous confirmé, le bouton « Appeler » apparaît dans le cadre du rendez-vous, si l’aidant a donné son numéro. Sinon, écrivez-lui dans la rubrique « Messages ». Votre propre numéro n’est donné qu’à l’aidant dont vous avez accepté le rendez-vous.',
  },
  {
    id: 'messages',
    question: 'Comment écrire à un aidant ?',
    keywords: ['message', 'messages', 'ecrire', 'repondre', 'reponse', 'discussion', 'conversation', 'parler'],
    answer:
      'Dans la rubrique « Messages », appuyez sur le nom de l’aidant : la discussion s’ouvre. Écrivez votre réponse dans la case en bas, puis appuyez sur « Envoyer ». Un aidant peut vous écrire dès qu’il s’intéresse à votre demande.',
  },
  {
    id: 'annuler-rdv',
    question: 'Comment annuler un rendez-vous ?',
    keywords: [
      'annuler',
      'annulation',
      'decommander',
      'empeche',
      'reporter',
      'deplacer',
      'annuler mon rendez vous',
      'annuler le rendez vous',
      'annuler rdv',
    ],
    answer:
      'Dans le cadre du rendez-vous, appuyez sur « Annuler ce rendez-vous » puis confirmez. L’aidant est prévenu par message et votre demande redevient visible pour les autres voisins. Pour changer seulement l’heure, le plus simple est d’écrire à l’aidant.',
  },
  {
    id: 'annuler-demande',
    question: 'Comment annuler une demande ?',
    keywords: ['annuler', 'supprimer', 'effacer', 'retirer', 'demande', 'plus besoin', 'regle'],
    answer:
      'Dans « Vos demandes », appuyez sur « Annuler » à côté de la demande, puis confirmez. Si un rendez-vous était prévu pour cette demande, il est annulé lui aussi et l’aidant est prévenu.',
  },
  {
    id: 'apres-visite',
    question: 'Que faire après la visite ?',
    keywords: ['apres', 'fini', 'termine', 'fait', 'avis', 'noter', 'note', 'etoiles', 'merci', 'remercier'],
    answer:
      'Appuyez sur « La visite est faite » dans le cadre du rendez-vous. Vous pourrez ensuite donner une note de 1 à 5 étoiles et un petit mot. Votre avis aide les autres voisins à choisir.',
  },
  {
    id: 'aidant-absent',
    question: 'L’aidant n’est pas venu, que faire ?',
    keywords: ['pas venu', 'absent', 'retard', 'oublie', 'personne', 'attend', 'lapin'],
    answer:
      'Appelez-le ou écrivez-lui d’abord : il a peut-être un simple retard. S’il ne peut pas venir, annulez le rendez-vous : votre demande redeviendra visible et un autre voisin pourra vous proposer son aide.',
  },
  {
    id: 'prix',
    question: 'Est-ce que c’est payant ?',
    suggested: true,
    keywords: ['payant', 'gratuit', 'prix', 'cout', 'coute', 'payer', 'argent', 'tarif', 'euros', 'combien'],
    answer:
      'L’inscription sur Proxi’Clic est gratuite. Le site ne gère aucun paiement : c’est de l’entraide entre voisins. Ne donnez jamais vos codes bancaires ni vos mots de passe, même à un aidant.',
  },
  {
    id: 'securite',
    question: 'Est-ce que c’est sûr ?',
    suggested: true,
    keywords: [
      'sur',
      'securite',
      'confiance',
      'arnaque',
      'danger',
      'peur',
      'inconnu',
      'fiable',
      'prudent',
      'escroquerie',
    ],
    answer:
      'Chaque aidant a un profil avec son quartier, ses compétences et les avis des voisins qu’il a déjà aidés. Quelques conseils : échangez d’abord par messages, restez à côté de l’aidant pendant la visite, ne donnez jamais vos mots de passe ni vos codes bancaires, et demandez à un proche d’être là pour la première visite si vous le souhaitez.',
  },
  {
    id: 'signaler',
    question: 'Comment signaler un membre ou un message ?',
    keywords: [
      'signaler',
      'signalement',
      'signale',
      'plainte',
      'plaindre',
      'insulte',
      'insultes',
      'harcele',
      'harcelement',
      'menace',
      'mechant',
      'denoncer',
      'faux profil',
      'mal parle',
      'demande de l argent',
    ],
    answer:
      'Dans la discussion ou sur le profil de la personne, appuyez sur « Signaler ». Choisissez la raison, ajoutez quelques mots, puis appuyez sur « Envoyer le signalement ». Un administrateur le lit et vous répond par e-mail. La personne ne saura pas que c’est vous. En cas de danger, appelez le 17 ou le 112.',
  },
  {
    id: 'aidants',
    question: 'Qui sont les aidants ?',
    keywords: ['aidant', 'aidants', 'qui sont', 'jeune', 'etudiant', 'benevole', 'profil', 'grade'],
    answer:
      'Ce sont des habitants de votre ville à l’aise avec le numérique : étudiants, jeunes actifs… Il faut avoir au moins 18 ans pour s’inscrire comme aidant. Sur leur profil, vous voyez leur quartier, leurs compétences, leur grade (qui augmente avec le nombre de visites) et les avis laissés par les voisins.',
  },
  {
    id: 'donnees',
    question: 'Qui voit mes informations ?',
    keywords: [
      'donnees',
      'information',
      'informations',
      'qui voit',
      'visible',
      'prive',
      'confidentiel',
      'vie privee',
      'naissance',
      'age',
      'nom',
    ],
    answer:
      'Les autres membres voient seulement votre prénom, l’initiale de votre nom et votre quartier. Votre adresse et votre numéro de téléphone ne sont donnés qu’à l’aidant dont vous avez accepté le rendez-vous. Votre date de naissance n’est jamais affichée.',
  },
  {
    id: 'affichage',
    question: 'Comment changer d’affichage ?',
    keywords: ['affichage', 'simplifie', 'complet', 'vue', 'page', 'changer', 'interface', 'compliqué', 'complique'],
    answer:
      'En affichage simplifié, tout est sur une seule page : tout en bas, appuyez sur « Passer à l’affichage complet ». En affichage complet, appuyez sur « Affichage simplifié » en haut de l’écran. Vous pouvez changer quand vous voulez.',
  },
  {
    id: 'texte',
    question: 'Le texte est trop petit',
    keywords: ['petit', 'grand', 'grossir', 'agrandir', 'lire', 'voir', 'taille', 'zoom', 'loupe', 'police'],
    answer:
      'Pour agrandir le texte : sur ordinateur, appuyez en même temps sur la touche « Ctrl » (« Cmd » sur Mac) et sur « + ». Sur téléphone ou tablette, écartez deux doigts sur l’écran. Pour revenir à la taille normale : « Ctrl » et « 0 ».',
  },
  {
    id: 'mot-de-passe',
    question: 'J’ai oublié mon mot de passe',
    keywords: ['mot de passe', 'oublie', 'connecter', 'connexion', 'identifiant', 'perdu', 'bloque'],
    answer:
      'Sur la page « Se connecter », appuyez sur « Mot de passe oublié ? » et indiquez votre adresse e-mail. Vous recevez un lien, valable 1 heure, pour choisir un nouveau mot de passe. Rien reçu ? Regardez dans les courriers indésirables. Après plusieurs essais ratés, la connexion est bloquée 15 minutes : patientez puis réessayez.',
  },
  {
    id: 'compte',
    question: 'Comment créer un compte ?',
    keywords: ['inscrire', 'inscription', 'creer', 'compte', 'commencer', 'rejoindre'],
    answer:
      'Appuyez sur « Créer un compte » en haut de la page. Choisissez « J’ai besoin d’aide », puis indiquez votre nom, votre e-mail, un mot de passe, votre date de naissance, votre code postal et votre quartier. Un proche peut vous aider à le faire.',
  },
  {
    id: 'preparer',
    question: 'Que préparer avant la visite ?',
    keywords: ['preparer', 'avant', 'prevoir', 'besoin', 'apporter', 'materiel', 'cable', 'wifi'],
    answer:
      'Gardez à portée de main l’appareil concerné, son chargeur ou ses câbles, et les codes utiles notés sur papier (par exemple le mot de passe du Wi-Fi, souvent écrit sous la box). Préparez aussi vos questions : l’aidant prendra le temps de vous expliquer.',
  },
  {
    id: 'page',
    question: 'Comment est organisée ma page ?',
    keywords: ['ou', 'trouver', 'page', 'organisee', 'rubrique', 'perdu', 'voir'],
    answer:
      'En affichage simplifié, tout est sur une seule page, de haut en bas : le rendez-vous confirmé (grand cadre rouge avec le bouton « Appeler »), les propositions des voisins (cadre blanc avec « Accepter » et « Refuser »), l’avis à donner après une visite, les messages, le bouton « Demander de l’aide », puis la liste de vos demandes. Le bouton « Une question ? » en bas à droite ouvre cet assistant.',
  },
  {
    id: 'bonjour',
    question: 'Bonjour',
    keywords: ['bonjour', 'salut', 'bonsoir', 'coucou', 'aide moi', 'aidez moi'],
    answer:
      'Bonjour ! Je peux vous expliquer comment demander de l’aide, accepter une proposition, écrire à un aidant ou annuler un rendez-vous. Posez votre question avec vos mots.',
  },
];

/** Boutons « Questions fréquentes ». */
export const SUGGESTED_QUESTIONS = KNOWLEDGE.filter((entry) => entry.suggested).map(({ id, question }) => ({
  id,
  question,
}));

export const FALLBACK_ANSWER =
  'Je n’ai pas bien compris votre question. Essayez avec d’autres mots, ou choisissez une des questions proposées. Vous pouvez aussi écrire à votre aidant dans la rubrique « Messages ».';

// ─── Recherche de la bonne fiche ───

/** Points d'une fiche : expression trouvée = 3, mot trouvé = 2, mot proche = 1, question identique = +10. */
function scoreOf(entry: KnowledgeEntry, question: string): number {
  const text = ` ${question} `;
  const words = new Set(question.split(' ').filter((word) => word.length > 2));
  let score = normalize(entry.question) === question ? 10 : 0;

  for (const keyword of entry.keywords.map(normalize)) {
    const isPhrase = keyword.includes(' ');
    const found = isPhrase ? text.includes(` ${keyword} `) : words.has(keyword);
    if (found) score += isPhrase ? 3 : 2;
    // Mot proche = même début : « annulation » / « annuler », « appelle » / « appeler ».
    else if (keyword.length > 4 && [...words].some((word) => word.startsWith(keyword.slice(0, 5)))) score += 1;
  }
  return score;
}

/** Meilleure fiche, ou null si rien ne colle (moins de 2 points). */
export function findAnswer(question: string): KnowledgeEntry | null {
  const normalized = normalize(question);
  let best: KnowledgeEntry | null = null;
  let bestScore = 1;
  for (const entry of KNOWLEDGE) {
    const score = scoreOf(entry, normalized);
    if (score > bestScore) [best, bestScore] = [entry, score];
  }
  return best;
}
