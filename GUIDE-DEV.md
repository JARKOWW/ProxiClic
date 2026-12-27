# Guide du développeur

Pour reprendre le code de Proxi'Clic sans aide. Mise en ligne : voir `DEPLOIEMENT.md`.

## 1. Démarrer

Il faut Node.js 20.12 ou plus récent.

```bash
npm install
cp .env.example .env     # puis remplir SESSION_SECRET (commande donnée dans le fichier)
npm run setup            # crée la base et la remplit avec des données fictives
npm run dev              # http://localhost:3000
```

`npm run setup` affiche le mot de passe des comptes fictifs. Deux comptes utiles :

- `monique.durand@example.fr` : demandeuse, affichage simplifié
- `lucas.martin@example.fr` : aidant

Pour voir la page `/admin`, mettre l'e-mail d'un compte dans `ADMIN_EMAILS` (fichier `.env`).

## 2. Comment ça marche

Le site est fait avec Next.js. Une page est calculée sur le serveur, qui lit la base. Un formulaire appelle une
**action** : une fonction qui tourne aussi sur le serveur.

```
page (src/app) ──► affiche des composants (src/components)
   │                        │ formulaire envoyé
   ▼                        ▼
lecture (src/lib)       action (src/actions)
   │                        │ vérifie, écrit, redirige
   └────────► base (src/db) ◄┘
```

Exemple, une demande du début à la fin :

| Étape | Ce que voit la personne | Code qui travaille |
| --- | --- | --- |
| 1 | Le demandeur publie sa demande | `actions/requests.ts` → `createRequest` |
| 2 | L'aidant la trouve dans la liste | `app/(app)/demandes/page.tsx` |
| 3 | L'aidant propose un rendez-vous | `actions/bookings.ts` → `createBooking` |
| 4 | Le demandeur accepte et donne son adresse | `actions/bookings.ts` → `acceptBooking` |
| 5 | Ils s'écrivent | `actions/messages.ts`, `lib/conversations.ts` |
| 6 | La visite est faite | `actions/bookings.ts` → `completeBooking` |
| 7 | Le demandeur donne son avis | `actions/reviews.ts` → `createReview` |

## 3. Où est quoi

```
src/
  app/            Les pages. Un dossier = une adresse. (Les noms entre parenthèses ne sont pas dans l'adresse.)
    (auth)/         connexion, inscription, mot de passe
    (app)/          membres : aidants, et demandeurs en affichage complet
    (simple)/       demandeurs en affichage simplifié : /mon-espace, /mon-compte
    signaler/       signaler un profil, une discussion, un avis, une demande
    api/            adresses appelées par le JavaScript du site (messages, photos, assistant…)
  actions/        Ce qui MODIFIE la base : une action par bouton ou formulaire
  components/     Les morceaux de page, rangés par sujet
    ui/             briques de base : champ, bouton, message, badge
    layout/         menu, pied de page, logo, messages de confirmation
    home/           une section de l'accueil par fichier
    simple/         les blocs de /mon-espace
    account/ requests/ bookings/ messages/ reviews/ reports/ helpers/ admin/ assistant/
  lib/            Ce qui LIT la base, les règles et les outils
  db/             schema.ts = les tables. index.ts = la connexion
  data/           liste officielle des communes
  proxy.ts        protection contre les scripts étrangers (CSP)
drizzle/          historique de la base (fichiers créés tout seuls, ne pas modifier)
scripts/          commandes npm run db:…   Données fictives dans scripts/demo/
```

Trois types de membres, trois accueils (choisis dans `lib/navigation.ts`) :

| Membre | Accueil | Taille du texte |
| --- | --- | --- |
| Aidant | `/demandes` | 16 px |
| Demandeur, affichage complet | `/mes-demandes` | 18 px |
| Demandeur, affichage simplifié (à partir de 45 ans, modifiable) | `/mon-espace` | 18 px |

## 4. « Je veux changer… »

| Je veux changer… | Fichier |
| --- | --- |
| Une couleur, une police, un style de bouton | `src/app/globals.css` |
| Un texte de l'accueil | `src/components/home/` |
| Le menu, le pied de page | `src/components/layout/Header.tsx`, `Footer.tsx` |
| Le message vert après une action (`?ok=…`) | `src/components/layout/Flash.tsx` |
| Les catégories, durées, horaires, longueurs maximum | `src/lib/constants.ts` |
| Les règles d'un formulaire et ses messages d'erreur | `src/lib/validation.ts` |
| Les âges (minimum, affichage simplifié) | `src/lib/age.ts` |
| Les grades des aidants | `src/lib/grades.ts` |
| Les compliments à cocher dans un avis | `src/lib/review-tags.ts` |
| Qui voit l'adresse, et combien de temps | `src/lib/address.ts` |
| Le nombre d'essais autorisés (connexion, messages…) | `src/lib/rate-limit.ts` |
| Les e-mails du compte (confirmation, mot de passe) | `src/lib/auth-emails.ts` |
| Les e-mails qui préviennent (rendez-vous, message, signalement) | `src/lib/notifications.ts` |
| Les raisons d'un signalement | `src/lib/constants.ts` (`REPORT_REASONS`) |
| Ce qu'on peut signaler, et ce que l'admin reçoit | `src/lib/reports.ts` |
| Les réponses de l'assistant | `src/lib/assistant-knowledge.ts` |
| Les consignes de l'IA et ce qu'elle relit | `src/lib/assistant-ai.ts` |
| Les durées de conservation des données | `src/lib/legal.ts` |
| Les textes légaux | `src/app/mentions-legales`, `confidentialite`, `cgu`, `accessibilite` |
| Les données fictives | `scripts/demo/data.ts` |

### Ajouter une colonne dans la base

1. La déclarer dans `src/db/schema.ts`.
2. `npm run db:generate` : crée un fichier dans `drizzle/`. Le relire.
3. `npm run db:migrate` : l'applique à la base locale. En ligne, c'est fait tout seul au déploiement.
4. Donnée personnelle ? L'ajouter aussi à l'export et à la suppression (`src/lib/account.ts`) et à la page
   `/confidentialite`.

### Ajouter un formulaire

1. Règles dans `src/lib/validation.ts`.
2. Action dans `src/actions/`. Copier une action existante : même ordre de vérifications.
3. Composant avec `useActionState` et les briques de `components/ui/`. Modèle court :
   `components/account/AddressForm.tsx`.

## 5. Règles à garder

**Sécurité**

- Toute action commence par `requireUser()` ou `requireAdmin()` (sauf connexion, inscription, mot de passe oublié).
  Cacher un bouton ne protège rien.
- Toujours vérifier que la ligne appartient au membre (`clientId`, `helperId`) avant de la montrer ou de la changer.
- Toujours vérifier ce qui arrive du navigateur avec les règles de `lib/validation.ts`.
- Ne jamais envoyer toute la fiche d'un autre membre à un composant `'use client'` : ce qu'il reçoit est lisible par
  le visiteur, même si ce n'est pas affiché. Envoyer seulement les champs utiles.
- Aucun mot de passe, jeton ou nom réel dans le code : le dépôt est public. Tout va dans `.env` ou chez Vercel.

**Base**

- Ne jamais modifier un fichier déjà présent dans `drizzle/`. En créer un nouveau.
- Ne pas renommer les clés enregistrées en base (catégories, statuts, compliments). Changer leur texte : oui.
- Après une modification : `refreshPages()`, sinon l'ancienne page reste affichée.

**Style du code**

- Noms du code en anglais. Textes du site et commentaires en français.
- Commentaires courts : dire *pourquoi*, pas répéter le code.
- Un fichier long se découpe en blocs : `// ─── Nom du bloc ───`. Un bloc qui grossit devient un fichier.
- Une page charge les données et assemble. Le détail va dans `components/`.
- Un texte ou un nombre utilisé à deux endroits va dans `lib/`.

**Accessibilité** (le public est âgé)

- Boutons et champs : 48 px de haut minimum. Les classes `.btn` et `.input` le font déjà.
- Chaque champ a un titre visible. Utiliser `components/ui/Field.tsx`.
- Jamais une information donnée seulement par une couleur.

## 6. Avant de publier

```bash
npm run format        # met le code en forme
npm run typecheck     # cherche les erreurs
npm run build         # construit le site comme en ligne
```

Il n'y a pas encore de tests automatiques. Vérifier à la main, avec Monique puis Lucas : se connecter, publier une
demande, proposer, accepter, écrire un message, donner un avis, signaler puis traiter le signalement dans `/admin`.

Ensuite : une branche, une pull request, puis fusion dans `main`. Vercel met `main` en ligne tout seul.

## 7. Quand ça casse

| Problème | Où regarder |
| --- | --- |
| `DATABASE_URL est manquant` | Le fichier `.env` n'existe pas ou est vide |
| `SESSION_SECRET est manquant ou trop court` | Mettre au moins 32 caractères dans `.env` |
| La mise en ligne échoue sur les migrations | Le journal Vercel donne la base visée et la vraie raison |
| Pas d'e-mail reçu | Sans `BREVO_API_KEY`, rien ne part. En local, l'e-mail s'affiche dans le terminal |
| Réglage oublié en ligne | Liste écrite au démarrage dans les journaux Vercel (`src/instrumentation.ts`) |
| Base locale abîmée | Arrêter `npm run dev`, puis `npm run db:reset` (efface la base locale) |
