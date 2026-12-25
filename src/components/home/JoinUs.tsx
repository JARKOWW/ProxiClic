import Link from 'next/link';

/** Grand cadre rouge « Rejoignez l'entraide… » en bas de l'accueil. Visiteurs seulement. */
export function JoinUs() {
  return (
    <section className="px-3 sm:px-4" aria-labelledby="rejoindre">
      <div className="bg-brand-700 relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] px-6 py-16 text-center text-white sm:px-10">
        {/* Ronds décoratifs */}
        <div aria-hidden="true" className="bg-brand-600 absolute -top-16 -left-16 h-56 w-56 rounded-full" />
        <div aria-hidden="true" className="bg-brand-800 absolute -right-10 -bottom-20 h-64 w-64 rounded-full" />

        <div className="relative">
          <h2 id="rejoindre" className="mx-auto max-w-3xl text-4xl font-extrabold sm:text-5xl">
            Rejoignez l’entraide numérique de votre quartier
          </h2>
          <p className="text-brand-100 mx-auto mt-4 max-w-2xl text-lg">
            Que vous ayez besoin d’un coup de main ou envie d’en donner un, l’inscription ne prend que quelques minutes.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/inscription?role=client" className="btn btn-lg text-brand-700 hover:bg-brand-100 bg-white">
              J’ai besoin d’aide <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/inscription?role=helper"
              className="btn btn-lg hover:text-brand-700 border-white text-white hover:bg-white"
            >
              Je propose mon aide
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
