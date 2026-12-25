// Infos des pages légales. Les noms et adresses viennent des variables LEGAL_* (.env.example),
// jamais du code : le dépôt est public. Valeur manquante → « [à compléter] » s'affiche sur la page.

export const MISSING = '[à compléter]';

const env = (name: string) => process.env[name]?.trim() || null;

// ─── Durées de conservation ───

/** Affichées dans la politique de confidentialité, appliquées par lib/purge.ts. */
export const RETENTION = {
  inactiveAccountYears: 3,
  unverifiedAccountDays: 30,
  cancelledRequestMonths: 12,
};

// ─── Hébergeur du site ───

type Host = { name: string; address: string; phone: string; website: string };

/** LEGAL_HOST choisit : vercel (par défaut) ou contabo (VPS). Téléphone : à relever sur leur site, puis LEGAL_HOST_PHONE. */
const HOSTS: Record<string, Host> = {
  vercel: {
    name: 'Vercel Inc.',
    address: '440 N Barranca Ave #4133, Covina, CA 91723, États-Unis',
    phone: MISSING,
    website: 'https://vercel.com',
  },
  contabo: {
    name: 'Contabo GmbH',
    address: 'Welfenstraße 22, 81541 Munich, Allemagne',
    phone: MISSING,
    website: 'https://contabo.com',
  },
};

function hostInfo(hostKey: string): Host {
  const known = HOSTS[hostKey] ?? HOSTS.vercel;
  return {
    name: env('LEGAL_HOST_NAME') ?? known.name,
    address: env('LEGAL_HOST_ADDRESS') ?? known.address,
    phone: env('LEGAL_HOST_PHONE') ?? known.phone,
    website: known.website,
  };
}

// ─── Hébergeur de la base ───

const TURSO_REGIONS: Record<string, string> = {
  'eu-central-1': 'Francfort (Allemagne)',
  'eu-west-1': 'Dublin (Irlande)',
};

/** Ville où Turso garde la base, lue dans DATABASE_URL. null = pas de Turso (simple fichier sur le serveur). */
function tursoLocation(): string | null {
  const host = env('DATABASE_URL')?.match(/[\w.-]+\.turso\.io/)?.[0];
  if (!host) return null;
  const region = Object.keys(TURSO_REGIONS).find((name) => host.includes(name));
  return region ? TURSO_REGIONS[region] : MISSING;
}

// ─── Tout ensemble ───

export function legalInfo() {
  const hostKey = env('LEGAL_HOST') ?? 'vercel';
  return {
    /** Date affichée en haut des pages légales. À changer à chaque modification de leur texte. */
    updatedAt: '25 décembre 2026',

    // Éditeur du site
    editorName: env('LEGAL_EDITOR_NAME') ?? MISSING,
    editorStatus: env('LEGAL_EDITOR_STATUS'),
    editorAddress: env('LEGAL_EDITOR_ADDRESS'),
    editorRegistration: env('LEGAL_EDITOR_REGISTRATION'),
    publicationDirector: env('LEGAL_PUBLICATION_DIRECTOR') ?? MISSING,
    contactEmail: env('LEGAL_CONTACT_EMAIL') ?? MISSING,
    contactConfigured: !!env('LEGAL_CONTACT_EMAIL'),

    // Hébergeurs
    host: hostInfo(hostKey),
    hostKey,
    tursoLocation: tursoLocation(),
    /** Contrat de données avec Turso. Offre payante seulement (supabase.com/terms, 7.b) : ne pas l'activer avant. */
    tursoDpa: env('LEGAL_TURSO_DPA') === '1',
  };
}

/** Lien « Signaler » : ouvre un e-mail. null si aucune adresse de contact. */
export function reportHref(subject: string): string | null {
  const { contactEmail, contactConfigured } = legalInfo();
  return contactConfigured ? `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}` : null;
}
