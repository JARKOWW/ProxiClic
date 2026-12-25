import { NextResponse } from 'next/server';
import { z } from 'zod';
import { askGroq, maskPersonalData, recentMessages } from '@/lib/assistant-ai';
import { FALLBACK_ANSWER, findAnswer } from '@/lib/assistant-knowledge';
import { TEXT_MAX } from '@/lib/constants';
import { clientIp, sameOrigin } from '@/lib/http';
import { rateLimit } from '@/lib/rate-limit';

/** Toute la discussion, la nouvelle question en dernier. Ici, pas de limite de longueur : `recentMessages` raccourcit. */
const bodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1) })).min(1),
});

const reply = (answer: string, source: 'ai' | 'faq' | 'limit' | 'error', status = 200) =>
  NextResponse.json({ answer, source }, { status });

/** Fenêtre « Une question ? » : l'IA répond si elle est branchée, sinon une fiche toute faite. */
export async function POST(request: Request) {
  // 1. Contrôles : bon site, pas trop de questions, message correct.
  if (!sameOrigin(request)) return reply('Requête refusée.', 'error', 403);

  const limit = await rateLimit('assistant', await clientIp());
  if (!limit.allowed) {
    return reply(`Vous avez posé beaucoup de questions. Réessayez dans ${limit.retryAfterMin} minutes.`, 'limit', 429);
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  const last = parsed.data?.messages.at(-1);
  // Seule la nouvelle question peut être refusée, jamais une ancienne réponse trop longue.
  if (!parsed.success || last?.role !== 'user' || last.content.length > TEXT_MAX.assistantQuestion) {
    return reply('Votre question est vide ou trop longue.', 'error', 400);
  }

  const messages = recentMessages(parsed.data.messages).map((message) => ({
    ...message,
    content: maskPersonalData(message.content),
  }));

  // 2. Avec l'IA, si la clé existe et que le quota du jour n'est pas atteint.
  const apiKey = process.env.GROQ_API_KEY;
  const today = new Date().toISOString().slice(0, 10);
  if (apiKey && (await rateLimit('assistant-ai', today)).allowed) {
    try {
      const answer = await askGroq(messages, apiKey);
      if (answer) return reply(answer, 'ai');
    } catch (error) {
      console.error('Assistant : Groq injoignable', error);
    }
  }

  // 3. Sinon : la fiche la plus proche.
  const question = messages.findLast((message) => message.role === 'user')?.content ?? '';
  return reply(findAnswer(question)?.answer ?? FALLBACK_ANSWER, 'faq');
}
