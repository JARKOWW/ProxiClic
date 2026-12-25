import { formatRating } from '@/lib/format';

/** Note sur 5 en étoiles : 4,6 → ★★★★★. Lue « Note : 4,6 sur 5 ». */
export function Stars({ value, size = 'text-xl' }: { value: number; size?: string }) {
  const filled = Math.round(value);
  return (
    <span className={`inline-flex ${size} leading-none`} role="img" aria-label={`Note : ${formatRating(value)} sur 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} aria-hidden="true" className={star <= filled ? 'text-brand-700' : 'text-line-strong'}>
          {star <= filled ? '★' : '☆'}
        </span>
      ))}
    </span>
  );
}
