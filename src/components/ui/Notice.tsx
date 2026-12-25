const TONES = {
  ok: { icon: '✓', style: 'border-ok-ink bg-ok-bg text-ok-ink' },
  error: { icon: '!', style: 'border-brand-700 bg-brand-50 text-brand-900' },
  info: { icon: 'i', style: 'border-brand-200 bg-brand-100 text-brand-900' },
};

/** Bandeau : confirmation (ok), erreur ou information. Lu à voix haute par les lecteurs d'écran. */
export function Notice({ tone = 'ok', children }: { tone?: keyof typeof TONES; children: React.ReactNode }) {
  const { icon, style } = TONES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-xl border-l-8 p-4 font-bold ${style}`}
    >
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-base"
      >
        {icon}
      </span>
      <div>{children}</div>
    </div>
  );
}
