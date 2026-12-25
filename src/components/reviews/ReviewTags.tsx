import { parseTags, REVIEW_TAGS } from '@/lib/review-tags';

type Props = {
  /** Colonne `tags` de l'avis : « patient,ponctuel ». */
  tags: string | null;
  /** Ajoute « × 3 » : combien de fois chaque compliment a été reçu. */
  counts?: Map<string, number>;
  /** Sur fond rouge : étiquettes blanches. */
  onDark?: boolean;
};

/** Compliments d'un avis, en étiquettes. */
export function ReviewTags({ tags, counts, onDark }: Props) {
  const list = parseTags(tags);
  if (list.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Compliments">
      {list.map((tag) => (
        <li key={tag} className={`badge ${onDark ? 'text-brand-900 bg-white' : 'bg-ok-bg text-ok-ink'}`}>
          <span aria-hidden="true">{REVIEW_TAGS[tag].icon}</span>
          {REVIEW_TAGS[tag].label}
          {counts?.has(tag) && (
            <span>
              <span aria-hidden="true">× </span>
              {counts.get(tag)}
              <span className="sr-only"> fois</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
