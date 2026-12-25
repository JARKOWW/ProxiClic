/** Cadre en pointillés quand une liste est vide. */
export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border-line-strong bg-brand-50 rounded-2xl border-2 border-dashed p-8 text-center">
      <h2 className="text-xl">{title}</h2>
      {children && <div className="text-ink-soft mx-auto mt-2 max-w-md">{children}</div>}
    </div>
  );
}
