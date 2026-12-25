// Assistant avec IA : envoie la question à Groq (modèle gratuit et open source). Actif si GROQ_API_KEY existe.
import { KNOWLEDGE } from './assistant-knowledge';

export type AssistantMessage = { role: 'user' | 'assistant'; content: string };

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';

// ─── Consignes données à l'IA ───

const SYSTEM_PROMPT = `Tu es l'assistant d'aide de Proxi'Clic, un site d'entraide numérique : des voisins à l'aise avec le numérique (les « aidants ») viennent gratuitement aider à domicile des personnes, souvent âgées, qui ont un souci avec un appareil (les « demandeurs »).

Comment répondre :
- En français, avec des phrases courtes et des mots simples, comme à une personne qui débute avec le numérique. Vouvoie toujours.
- 5 phrases au maximum. Pour une marche à suivre, donne au plus 4 étapes numérotées. Texte brut uniquement : pas d'astérisques, pas de Markdown, pas de tableaux, pas de jargon.
- Pour le fonctionnement du site, appuie-toi uniquement sur la fiche ci-dessous. N'invente jamais un bouton, une page ou un service qui n'y figure pas.
- Pour une question pratique sur un appareil (imprimante, Wi-Fi, téléphone, e-mails, télévision…), donne un ou deux conseils simples et sans risque. Si cela demande une manipulation délicate, conseille de publier une demande d'aide pour qu'un voisin vienne.
- Ne demande jamais et n'accepte jamais de mot de passe, code bancaire ou code reçu par SMS. Si la personne en parle, rappelle-lui de ne jamais les communiquer.
- Si un message semble être une arnaque (faux conseiller, paiement urgent, colis, remboursement…), dis-le clairement et conseille de ne rien payer et de ne pas cliquer.
- Pour une urgence de santé ou un danger, dis d'appeler le 15 ou le 112.
- Si tu ne sais pas, dis-le simplement et propose de publier une demande d'aide.

Fiche du site :
${KNOWLEDGE.map((entry) => `- ${entry.question} ${entry.answer}`).join('\n')}`;

// ─── Mémoire de la discussion ───

/** L'IA relit la question + les 5 derniers échanges. Le reste est oublié : Groq limite la taille des envois. */
const MAX_MESSAGES = 11;
/** Un message plus long est coupé à cette taille. */
const MAX_LENGTH = 1500;

/** Garde la fin de la discussion, avec des messages raccourcis. À appeler AVANT `maskPersonalData`. */
export function recentMessages(messages: AssistantMessage[]): AssistantMessage[] {
  return messages
    .slice(-MAX_MESSAGES)
    .map((message) => ({ ...message, content: message.content.slice(0, MAX_LENGTH) }));
}

// ─── Vie privée ───

/** Masque e-mails, téléphones, IBAN et longs numéros AVANT l'envoi : Groq est aux États-Unis (RGPD). */
export function maskPersonalData(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[adresse e-mail masquée]')
    .replace(/\bFR\d{2}(?:[ ]?[A-Z0-9]{4}){5,6}\b/gi, '[IBAN masqué]')
    .replace(/(?:\+33|0)\s?[1-9](?:[\s.-]?\d{2}){4}/g, '[numéro masqué]')
    .replace(/\d(?:[\s-]?\d){5,}/g, '[chiffres masqués]');
}

// ─── Appel à Groq ───

/** Réponse de l'IA, ou null si elle ne répond pas. */
export async function askGroq(messages: AssistantMessage[], apiKey: string): Promise<string | null> {
  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || DEFAULT_MODEL,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      reasoning_effort: 'low',
      include_reasoning: false,
      max_completion_tokens: 1024,
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    console.error('Assistant : réponse Groq', response.status, (await response.text()).slice(0, 300));
    return null;
  }
  const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  return plainText(data.choices?.[0]?.message?.content ?? '') || null;
}

/** La fenêtre affiche du texte brut : on retire gras, titres et puces Markdown. */
const plainText = (markdown: string) =>
  markdown
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[*-]\s+/gm, '• ')
    .replace(/[ \t]+$/gm, '')
    .trim();
