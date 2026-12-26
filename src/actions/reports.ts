'use server';
// Signaler un profil, une discussion, un avis ou une demande. Le traitement est dans actions/admin.ts.

import { db } from '@/db';
import { reports } from '@/db/schema';
import { requireUser } from '@/lib/auth';
import type { ReportType } from '@/lib/constants';
import { fieldErrors, FIX_FIELDS, formValues, type FormState } from '@/lib/form';
import { emailNewReport } from '@/lib/notifications';
import { rateLimit } from '@/lib/rate-limit';
import { refreshPages } from '@/lib/refresh';
import { findReportTarget } from '@/lib/reports';
import { reportSchema, reportTargetSchema } from '@/lib/validation';

export async function createReport(
  type: ReportType,
  targetId: number,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = formValues(formData);

  // 1. Le formulaire est-il bon ?
  const target = reportTargetSchema.safeParse({ type, id: targetId });
  if (!target.success) return { error: 'Ce contenu est introuvable.', values };
  const parsed = reportSchema.safeParse(values);
  if (!parsed.success) return { error: FIX_FIELDS, fieldErrors: fieldErrors(parsed.error), values };
  if (!(await rateLimit('report', user.id)).allowed) {
    return { error: 'Vous avez envoyé beaucoup de signalements aujourd’hui. Réessayez demain.', values };
  }

  // 2. Peut-il voir ce qu'il signale ?
  const found = await findReportTarget(target.data.type, target.data.id, user);
  if (!found) return { error: 'Ce contenu est introuvable.', values };

  // 3. Enregistre, avec la copie du contenu.
  await db.insert(reports).values({
    reporterId: user.id,
    reportedId: found.reportedId,
    type: target.data.type,
    targetId: target.data.id,
    content: found.content,
    ...parsed.data,
  });
  emailNewReport({ type: target.data.type, reason: parsed.data.reason, reportedId: found.reportedId });

  refreshPages();
  return { success: 'Merci, votre signalement est envoyé. Un administrateur va le lire et vous répondra par e-mail.' };
}
