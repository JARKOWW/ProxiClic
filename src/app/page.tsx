import Image from 'next/image';
import Link from 'next/link';
import { Flash } from '@/components/Flash';
import { Footer, Header } from '@/components/Header';
import { PhotoGallery } from '@/components/PhotoGallery';
import { ReportLink } from '@/components/ReportLink';
import { formatRating, ReviewTags } from '@/components/ui';
import { getCurrentUser, homeFor } from '@/lib/auth';
import { CATEGORIES, CATEGORY_KEYS } from '@/lib/constants';
import { displayName, formatRelative } from '@/lib/format';
import { GRADES, gradeFor } from '@/lib/grades';
import { communityStats, latestOpenRequests, latestReviews, topHelpers } from '@/lib/stats';

// Les chiffres, avis et classements viennent de la base : la page est toujours rendue à la demande.
export const dynamic = 'force-dynamic';

const STEPS = [
  {
    title: 'Décrivez votre besoin',
    text: 'Une imprimante à installer, un Wi-Fi qui décroche, un nouveau téléphone à régler : écrivez-le en quelques lignes.',
  },
  {
    title: 'Un voisin vous répond',
    text: 'Un aidant du quartier vous propose un jour et une heure. Vous pouvez lui écrire avant d’accepter.',
  },
  {
    title: 'Il vient chez vous',
    text: 'Il passe chez vous à l’heure prévue, règle le problème avec vous et vous montre comment refaire.',
  },
];

const FAQ = [
  {
    question: 'Faut-il être à l’aise avec l’informatique pour s’inscrire ?',
    answer:
      'Non. Le site est écrit en gros caractères, avec de grands boutons et des explications simples. Si vous savez lire un e-mail, vous saurez publier une demande. Un proche peut aussi vous aider à créer votre compte.',
  },
  {
    question: 'Qui sont les aidants ?',
    answer:
      'Des habitants de votre ville : lycéens, étudiants, jeunes actifs. Chacun a un profil avec son quartier, ses compétences, son grade et les avis laissés par les voisins qu’il a déjà aidés.',
  },
  {
    question: 'Mes informations personnelles sont-elles protégées ?',
    answer:
      'Oui. Les autres membres ne voient que votre prénom, l’initiale de votre nom et votre quartier. Votre numéro de téléphone n’est communiqué qu’à la personne avec qui un rendez-vous est confirmé, et votre adresse n’est jamais affichée.',
  },
  {
    question: 'Comment choisir entre plusieurs propositions ?',
    answer:
      'Pour chaque proposition, vous voyez le créneau proposé, la présentation de l’aidant, son grade et sa note moyenne. Vous pouvez lui écrire avant d’accepter. Les autres propositions sont alors refusées automatiquement.',
  },
  {
    question: 'Que se passe-t-il après la visite ?',
    answer:
      'Vous indiquez que l’intervention a eu lieu, puis vous pouvez laisser une note de 1 à 5 étoiles et un petit mot. Vos avis aident les autres voisins à choisir et font progresser l’aidant dans les grades.',
  },
];

const SAFETY_TIPS = [
  'Ne communiquez jamais vos mots de passe ni vos codes bancaires, même à un aidant.',
  'Restez à côté de l’aidant pendant l’intervention : c’est aussi le meilleur moyen d’apprendre.',
  'Échangez d’abord par la messagerie du site pour faire connaissance.',
  'En cas de doute, demandez à un proche d’être présent lors de la première visite.',
];

export default async function HomePage({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const { ok } = await searchParams;
  const [user, stats, helpers, reviews, openRequests] = await Promise.all([
    getCurrentUser(),
    communityStats(),
    topHelpers(3),
    latestReviews(6),
    latestOpenRequests(3),
  ]);

  const figures = [
    { value: String(stats.members), label: stats.members > 1 ? 'voisins inscrits' : 'voisin inscrit' },
    { value: String(stats.completed), label: stats.completed > 1 ? 'coups de main réalisés' : 'coup de main réalisé' },
    {
      value: stats.average === null ? '-' : `${formatRating(stats.average)} / 5`,
      label: stats.reviewCount > 0 ? `note moyenne sur ${stats.reviewCount} avis` : 'note moyenne',
    },
    { value: String(stats.neighborhoods), label: stats.neighborhoods > 1 ? 'quartiers couverts' : 'quartier couvert' },
  ];

  const topHelper = helpers[0];

  return (
    <>
      <Header user={user} />
      <main id="contenu" className="flex-1 overflow-x-clip">
        {ok && (
          <div className="container-page pt-6">
            <Flash code={ok} />
          </div>
        )}
        {/* Accroche */}
        <section className="container-page grid items-center gap-12 pt-12 pb-16 md:grid-cols-[11fr_9fr] md:pt-16 md:pb-20">
          <div>
            <p className="eyebrow">L’informatique à domicile</p>
            <h1 className="mt-4 text-5xl font-extrabold sm:text-6xl">
              Un voisin vient vous aider avec vos <span className="text-brand-700">appareils</span>.
            </h1>
            <p className="text-ink-soft mt-6 max-w-xl text-xl">
              Proxi’Clic met en relation les habitants d’un même quartier : des jeunes à l’aise avec le numérique donnent
              un coup de main à ceux qui en ont besoin, directement à la maison.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {user ? (
                <Link href={homeFor(user)} className="btn btn-primary btn-lg">
                  Accéder à mon espace <span aria-hidden="true">→</span>
                </Link>
              ) : (
                <>
                  <Link href="/inscription?role=client" className="btn btn-primary btn-lg">
                    J’ai besoin d’aide <span aria-hidden="true">→</span>
                  </Link>
                  <Link href="/inscription?role=helper" className="btn btn-secondary btn-lg">
                    Je propose mon aide
                  </Link>
                </>
              )}
            </div>
            {stats.average !== null && (
              <p className="text-ink-soft mt-8">
                Note moyenne de <strong className="text-ink">{formatRating(stats.average)} sur 5</strong>, d’après{' '}
                {stats.reviewCount} avis laissés par des voisins.
              </p>
            )}
          </div>

          {/* Visuel : logo et deux informations tirées de la base */}
          <div className="mx-auto w-full max-w-md">
            <Image
              src="/logo-proxiclic.png"
              alt=""
              width={512}
              height={512}
              priority
              className="border-line w-full rounded-2xl border bg-white"
            />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {stats.completed > 0 && (
              <p className="sticker">
                <span aria-hidden="true" className="bg-ok-bg flex h-11 w-11 items-center justify-center rounded-full text-xl">
                  ✓
                </span>
                <span className="leading-tight">
                  <span className="font-display block text-2xl">{stats.completed}</span>
                  <span className="text-ink-soft text-sm font-normal">coups de main réalisés</span>
                </span>
              </p>
            )}
            {topHelper && (
              <p className="sticker">
                <span aria-hidden="true" className="bg-brand-100 flex h-11 w-11 items-center justify-center rounded-full text-xl">
                  {gradeFor(topHelper.stats.completed).icon}
                </span>
                <span className="leading-tight">
                  <span className="block">{displayName(topHelper)}</span>
                  <span className="text-ink-soft text-sm font-normal">{gradeFor(topHelper.stats.completed).name}</span>
                </span>
              </p>
            )}
            </div>
          </div>
        </section>

        {/* Chiffres clés */}
        <section aria-labelledby="chiffres" className="container-page">
          <h2 id="chiffres" className="sr-only">
            Proxi’Clic en chiffres
          </h2>
          <dl className="border-line grid grid-cols-2 gap-y-6 border-y py-6 md:grid-cols-4">
            {figures.map((figure) => (
              <div key={figure.label} className="flex flex-col-reverse px-2">
                <dt className="text-ink-soft mt-1">{figure.label}</dt>
                <dd className="font-display text-brand-700 text-4xl font-extrabold">{figure.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Sujets */}
        <section className="container-page py-20" aria-labelledby="sujets">
          <h2 id="sujets" className="text-4xl sm:text-5xl">
            Pour quoi peut-on demander de l’aide ?
          </h2>
          <p className="page-lead">Les problèmes d’ordinateur, de téléphone ou d’internet de tous les jours.</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORY_KEYS.map((key) => (
              <li key={key} className="border-line flex min-h-14 items-center gap-3 rounded-xl border bg-white px-4 py-2 text-lg font-bold">
                <span aria-hidden="true" className="text-2xl">
                  {CATEGORIES[key].icon}
                </span>
                {CATEGORIES[key].label}
              </li>
            ))}
          </ul>
        </section>

        {/* Étapes */}
        <section className="px-3 sm:px-4" aria-labelledby="etapes">
          <div className="bg-brand-50 border-line mx-auto max-w-6xl rounded-2xl border px-4 py-16 sm:px-10">
            <div className="mx-auto max-w-5xl">
              <h2 id="etapes" className="text-4xl sm:text-5xl">
                Comment ça marche ?
              </h2>
              <ol className="mt-10 grid gap-5 md:grid-cols-3">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="card">
                    <span aria-hidden="true" className="bg-brand-700 font-display flex h-10 w-10 items-center justify-center rounded-full text-xl font-bold text-white">
                      {index + 1}
                    </span>
                    <h3 className="mt-4 text-2xl">{step.title}</h3>
                    <p className="text-ink-soft mt-2">{step.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Aidants à l'honneur */}
        {helpers.length > 0 && (
          <section className="container-page py-20" aria-labelledby="aidants">
            <h2 id="aidants" className="text-4xl sm:text-5xl">
              Les aidants les plus actifs
            </h2>
            <p className="page-lead">Classés selon le nombre d’interventions réalisées.</p>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {helpers.map((helper, index) => (
                <li key={helper.id} className="border-line flex flex-col rounded-2xl border bg-white p-6">
                  <p className="text-ink-soft text-sm font-bold">
                    <span className="sr-only">Numéro </span>
                    <span aria-hidden="true">N° </span>
                    {index + 1}
                  </p>
                  <h3 className="mt-1 text-2xl">{displayName(helper)}</h3>
                  <p className="text-ink-soft">
                    {helper.neighborhood}, {helper.city}
                  </p>
                  <p className="mt-4">
                    <span className="badge bg-brand-100 text-brand-900">
                      <span aria-hidden="true">{gradeFor(helper.stats.completed).icon}</span>
                      {gradeFor(helper.stats.completed).name}
                    </span>
                  </p>
                  <p className="mt-3 flex flex-wrap items-center gap-2">
                    {helper.stats.average !== null && (
                      <span
                        className="badge bg-warn-bg text-warn-ink"
                        role="img"
                        aria-label={`Note : ${formatRating(helper.stats.average)} sur 5`}
                      >
                        ★ {formatRating(helper.stats.average)}
                      </span>
                    )}
                    <span>
                      <strong>{helper.stats.completed}</strong>{' '}
                      {helper.stats.completed > 1 ? 'interventions' : 'intervention'}
                    </span>
                  </p>
                  {helper.bio && <p className="mt-4 flex-1">{helper.bio}</p>}
                  {helper.skills && (
                    <p className="text-ink-soft mt-4 text-sm">{helper.skills}</p>
                  )}
                  <p className="mt-5">
                    <Link
                      href={`/aidants/${helper.id}`}
                      className="link"
                    >
                      Voir le profil et les avis<span className="sr-only"> de {displayName(helper)}</span>{' '}
                      <span aria-hidden="true">→</span>
                    </Link>
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Grades */}
        <section className="px-3 sm:px-4" aria-labelledby="grades">
          <div className="bg-ink mx-auto max-w-6xl rounded-2xl px-4 py-16 text-white sm:px-10">
            <div className="mx-auto max-w-5xl">
              <h2 id="grades" className="text-4xl sm:text-5xl">
                Les grades Proxi’Clic
              </h2>
              <p className="text-brand-100 mt-2 max-w-2xl text-lg">
                Un aidant change de grade en fonction du nombre d’interventions qu’il a menées.
              </p>
              <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {GRADES.map((grade, index) => (
                  <li
                    key={grade.name}
                    className={`flex flex-col rounded-xl p-5 ${
                      index === GRADES.length - 1 ? 'bg-brand-700 text-white' : 'text-ink bg-white'
                    }`}
                  >
                    <span className="flex items-center justify-between">
                      <span aria-hidden="true" className="text-4xl">
                        {grade.icon}
                      </span>
                      <span aria-hidden="true" className="font-display text-xl font-bold opacity-60">
                        {index + 1}
                      </span>
                    </span>
                    <h3 className="mt-4 text-xl">{grade.name}</h3>
                    <p className={`mt-1 text-sm ${index === GRADES.length - 1 ? 'text-brand-100' : 'text-ink-soft'}`}>
                      {grade.description}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* Avis */}
        {reviews.length > 0 && (
          <section className="container-page py-20" aria-labelledby="avis">
            <h2 id="avis" className="text-4xl sm:text-5xl">
              Les derniers avis
            </h2>
            <p className="page-lead">
              Avis vérifiés : seul un demandeur dont le rendez-vous a eu lieu peut noter l’aidant, une fois par
              intervention. Tous les avis sont publiés, du plus récent au plus ancien.
            </p>
            <ul className="mt-8 gap-5 space-y-5 md:columns-2 lg:columns-3">
              {reviews.map((review) => {
                return (
                  <li key={review.id} className="border-line break-inside-avoid rounded-2xl border bg-white p-6">
                    <span
                      className="badge bg-warn-bg text-warn-ink"
                      role="img"
                      aria-label={`Note : ${review.rating} sur 5`}
                    >
                      {'★'.repeat(review.rating)}
                      <span className="opacity-40">{'★'.repeat(5 - review.rating)}</span>
                    </span>
                    <blockquote className="mt-4 text-lg">{review.comment}</blockquote>
                    {review.tags && (
                      <div className="mt-4">
                        <ReviewTags tags={review.tags} />
                      </div>
                    )}
                    {review.photos.length > 0 && (
                      <div className="mt-4">
                        <PhotoGallery photos={review.photos} label={`Photos de l’avis de ${displayName(review.author)}`} />
                      </div>
                    )}
                    <div className="border-line mt-5 border-t pt-4">
                      <p className="leading-snug">
                        <strong>{displayName(review.author)}</strong>
                        <span className="text-ink-soft"> · {review.author.neighborhood}</span>
                        <span className="text-ink-soft block text-sm">
                          Aidé(e) par{' '}
                          <Link href={`/aidants/${review.helper.id}`} className="font-bold underline underline-offset-4">
                            {displayName(review.helper)}
                          </Link>
                        </span>
                      </p>
                    </div>
                    <p className="mt-3 text-right">
                      <ReportLink
                        subject={`Signalement de l’avis n° ${review.id}`}
                        label="Signaler cet avis"
                        className="text-ink-soft"
                      />
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Demandes récentes */}
        {openRequests.length > 0 && (
          <section className="px-3 sm:px-4" aria-labelledby="recentes">
            <div className="bg-brand-50 border-line mx-auto max-w-6xl rounded-2xl border px-4 py-16 sm:px-10">
              <div className="mx-auto max-w-5xl">
                <h2 id="recentes" className="text-4xl sm:text-5xl">
                  Demandes récentes
                </h2>
                <p className="page-lead">Ces voisins attendent encore qu’un aidant leur réponde.</p>
                <ul className="mt-10 grid gap-5 md:grid-cols-3">
                  {openRequests.map((request) => (
                    <li key={request.id} className="card flex flex-col">
                      <span aria-hidden="true" className="text-3xl">
                        {CATEGORIES[request.category].icon}
                      </span>
                      <p className="text-brand-700 mt-4 text-sm font-bold tracking-wide uppercase">
                        {CATEGORIES[request.category].label}
                      </p>
                      <h3 className="mt-1 flex-1 text-xl">{request.title}</h3>
                      <p className="text-ink-soft border-line mt-4 border-t pt-3">
                        {request.neighborhood}, {request.city} · {formatRelative(request.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
                {(!user || user.role === 'helper') && (
                  <Link href={user ? '/demandes' : '/inscription?role=helper'} className="btn btn-primary btn-lg mt-10">
                    {user ? 'Voir toutes les demandes' : 'Devenir aidant pour y répondre'} <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Questions fréquentes et conseils */}
        <section className="container-page grid gap-10 py-20 lg:grid-cols-[3fr_2fr]">
          <div>
            <h2 className="text-4xl sm:text-5xl">Questions fréquentes</h2>
            <div className="mt-8 space-y-3">
              {FAQ.map((item) => (
                <details key={item.question} className="group border-line open:border-brand-700 rounded-xl border bg-white">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 px-6 py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <span aria-hidden="true" className="text-brand-700 shrink-0 text-2xl leading-none group-open:hidden">
                      +
                    </span>
                    <span aria-hidden="true" className="text-brand-700 hidden shrink-0 text-2xl leading-none group-open:inline">
                      -
                    </span>
                  </summary>
                  <p className="text-ink-soft px-6 pb-6">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>

          <aside aria-labelledby="conseils" className="bg-brand-700 self-start rounded-2xl p-7 text-white lg:mt-14">
            <h2 id="conseils" className="text-3xl">
              Nos conseils de prudence
            </h2>
            <ul className="mt-5 space-y-4">
              {SAFETY_TIPS.map((tip) => (
                <li key={tip} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="text-brand-700 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white font-bold"
                  >
                    ✓
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </aside>
        </section>

        {/* Appel à l'action */}
        {!user && (
          <section className="px-3 sm:px-4" aria-labelledby="rejoindre">
            <div className="bg-brand-700 mx-auto max-w-6xl rounded-2xl px-6 py-16 text-center text-white sm:px-10">
              <div>
                <h2 id="rejoindre" className="mx-auto max-w-3xl text-4xl font-extrabold sm:text-5xl">
                  Inscrivez-vous dans votre quartier
                </h2>
                <p className="text-brand-100 mx-auto mt-4 max-w-2xl text-lg">
                  Pour demander de l’aide ou pour en proposer. Il suffit de quelques informations : nom, ville, quartier et adresse e-mail.
                </p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link href="/inscription?role=client" className="btn btn-lg text-brand-700 hover:bg-brand-100 bg-white">
                    J’ai besoin d’aide <span aria-hidden="true">→</span>
                  </Link>
                  <Link href="/inscription?role=helper" className="btn btn-lg hover:text-brand-700 border-white text-white hover:bg-white">
                    Je propose mon aide
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
