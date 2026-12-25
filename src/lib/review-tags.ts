// Compliments à cocher dans un avis (« Patient », « Ponctuel »…).

// Les clés sont enregistrées en base : en ajouter, oui ; en renommer, non.
export const REVIEW_TAG_KEYS = ['patient', 'pedagogue', 'ponctuel', 'efficace', 'souriant', 'soigneux'] as const;
export type ReviewTag = (typeof REVIEW_TAG_KEYS)[number];

export const REVIEW_TAGS: Record<ReviewTag, { label: string; icon: string }> = {
  patient: { label: 'Patient', icon: '🧘' },
  pedagogue: { label: 'Explications claires', icon: '🎓' },
  ponctuel: { label: 'Ponctuel', icon: '⏰' },
  efficace: { label: 'Efficace', icon: '⚡' },
  souriant: { label: 'Souriant', icon: '😊' },
  soigneux: { label: 'Soigneux', icon: '🧹' },
};

/** Colonne `tags` (« patient,ponctuel ») → liste de compliments. Les clés inconnues sont ignorées. */
export function parseTags(tags: string | null | undefined): ReviewTag[] {
  if (!tags) return [];
  return tags.split(',').filter((tag): tag is ReviewTag => tag in REVIEW_TAGS);
}
