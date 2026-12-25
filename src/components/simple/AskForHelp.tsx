import { SimpleRequestForm } from './SimpleRequestForm';

/** « + Demander de l'aide » : on déplie pour remplir. `open` = déjà déplié à l'arrivée. */
export function AskForHelp({ open }: { open: boolean }) {
  return (
    <section aria-labelledby="demander-titre" className="card">
      <details className="simple-fold" open={open}>
        <summary>
          <span id="demander-titre" className="flex items-center gap-4 text-xl">
            <span
              aria-hidden="true"
              className="bg-brand-700 flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl text-white"
            >
              +
            </span>
            Demander de l’aide
          </span>
        </summary>
        <div className="mt-5">
          <SimpleRequestForm />
        </div>
      </details>
    </section>
  );
}
