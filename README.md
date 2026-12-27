# Proxi'Clic — L'informatique à domicile

Neighbourhood tech-support platform. Tech-savvy young helpers (*aidants*) assist seniors and other residents (*demandeurs*) with home IT tasks: printer setup, Wi-Fi trouble, smartphone training, online paperwork, and so on.

The whole interface, its notifications and the sample data are in French.

**Developers: start with [`GUIDE-DEV.md`](GUIDE-DEV.md)** (French): how the code is organised, which file to edit for what, rules to keep.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Database | SQLite via libSQL (`@libsql/client`) — a single local file, no server to install |
| ORM / migrations | Drizzle ORM + Drizzle Kit |
| Auth | bcrypt password hashing (`bcryptjs`, cost 12), signed JWT session (`jose`) in an HttpOnly cookie |
| Validation | Zod, on every server action and API route |
| Styling | Tailwind CSS v4, Atkinson Hyperlegible typeface |

## Getting started

Requires Node.js 20.12 or newer.

```bash
npm install
cp .env.example .env          # then set SESSION_SECRET (see below)
npm run setup                 # applies migrations + loads the French sample data
npm run dev                   # http://localhost:3000
```

### Demo accounts

Every seeded account shares one password, taken from `SEED_PASSWORD` in `.env`. If it is empty, `npm run db:seed` generates a random one. Either way, the seed script prints the password and two handy accounts (a demandeuse and an aidant) when it finishes. The account list lives in `scripts/demo/data.ts`. All sample members live in Lyon.

## Environment variables

Defined in `.env` (never committed; `.env.example` is the template).

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | yes | libSQL URL. Local file by default: `file:./data/proxitech.db` (relative to the project root) |
| `SESSION_SECRET` | yes | Key used to sign session cookies, 32 characters minimum. Generate one with `openssl rand -base64 48` |
| `APP_URL` | in production | Public URL of the site, used in e-mail links |
| `BREVO_API_KEY`, `EMAIL_FROM` | in production | Transactional e-mails (address confirmation, forgotten password, notifications). Without them, e-mails are printed to the terminal |
| `NOTICE_DAILY_LIMIT` | no | Maximum notification e-mails per day for the whole site (200 by default) |
| `ADMIN_EMAILS` | no | Comma-separated admin addresses (moderation page `/admin`) |
| `CRON_SECRET` | on Vercel | Protects the daily purge route called by Vercel Cron |

The app refuses to start a session if `SESSION_SECRET` is missing or too short.

## Database commands

| Command | What it does |
| --- | --- |
| `npm run db:migrate` | Applies the SQL migrations in `drizzle/` |
| `npm run db:seed` | Empties every table, then inserts the sample data (10 members, 25 requests, bookings, reviews, conversations) |
| `npm run setup` | `db:migrate` followed by `db:seed` |
| `npm run db:reset` | Deletes the local SQLite file, then migrates and seeds again. Stop the dev server first |
| `npm run db:generate` | Generates a new migration after editing `src/db/schema.ts` |
| `npm run db:studio` | Opens Drizzle Studio to browse the data |
| `npm run db:purge` | Deletes data past its retention period (run daily in production) |
| `npm run db:remove-demo` | Deletes the demo accounts (`@example.fr`) and everything attached to them, before opening to the public |
| `npm run db:rotate-demo` | Gives the demo accounts a new random password (or `SEED_PASSWORD`) and signs them out |

Schema change workflow: edit `src/db/schema.ts` → `npm run db:generate` → `npm run db:migrate`.

## Other scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | TypeScript check |
| `npm run format` | Formats the code with Prettier |

## Features

**Accounts and profiles**
- Registration and login, with two roles chosen at sign-up: *demandeur* (needs help) or *aidant* (offers help).
- Profile with postcode, city (chosen from the official list of French municipalities), neighbourhood, optional phone number, introduction and (for helpers) skills.
- Privacy by default: other members only see a first name, the initial of the surname and the neighbourhood. The phone number is shown only to the other party of a confirmed appointment, and the client's address only to the helper of that appointment.

**Requests and booking**
- A client publishes a request (category, title, description, availability).
- Helpers browse the open requests of their city — their own neighbourhood first — and can filter by category. Cities are matched by INSEE code (`src/lib/communes.ts`), not by the spelling of their name.
- A helper proposes an appointment through the booking dialog: day picker (next 14 days), time slots, duration and an optional note.
- The client accepts one proposal (the others are declined automatically) or declines it. Accepting asks for the address of the visit, which the helper sees in *Rendez-vous* until the appointment is done or cancelled, and at most 7 days after its date. Either party can cancel a confirmed appointment, which reopens the request. Once the appointment time has passed, either party can mark it as done.

**Messaging**
- One conversation per helper and request, opened by a proposal or by "Envoyer un message".
- Chat window with near-real-time updates (polling every 3 seconds), unread counters in the navigation and the conversation list.
- Booking events (proposal, confirmation, cancellation) are posted into the conversation.

**Notification e-mails** (`src/lib/notifications.ts`)
- Sent for a proposal received, confirmed, declined or cancelled, for a new message (one e-mail per conversation until it is read) and, to administrators, for a new report. They never contain an address or the text of a message, only a link to the page.
- They leave after the page has answered (`after()`), at most 20 per day for one member and `NOTICE_DAILY_LIMIT` for the whole site. Demo accounts (`@example.fr`) never receive any.

**Reviews and grades**
- After a completed appointment, the client can rate the helper from 1 to 5 stars and leave a comment (one review per appointment).
- A review can carry quick compliments (patient, punctual, clear explanations…) and up to 3 photos or screenshots. Images are resized to JPEG in the browser (which also strips metadata such as GPS position), checked on the server (count, weight, real format) and stored in the `review_photos` table, so no file storage service is needed. They are served by `/api/photos/[id]` and open in a full-screen viewer.
- The helper can post one public reply under each review received.
- Every helper has a public profile page (`/aidants/[id]`): grade, rating breakdown, compliments received, photo gallery and all reviews. It only shows what other members may see (first name, initial, neighbourhood, introduction, skills).
- Helpers earn a grade from their number of completed interventions (thresholds in `src/lib/grades.ts`): Nouvel aidant, Voisin serviable (1), Aidant confirmé (3), Expert du quartier (5), Ange gardien du numérique (10).
- Grade and average rating appear on each proposal a client receives, on the helper's profile and on the landing page.

**Reports and moderation**
- Any member can report a helper's profile, one of their conversations, a review or a request (`/signaler/[type]/[id]`): a reason, an optional explanation. A copy of the content is stored with the report, so later edits do not hide it; for a conversation, only the last 30 messages are copied.
- Administrators see open reports at the top of `/admin` (with a counter in the menu) and can suspend the member, remove the review or request, reply by e-mail and mark the report as handled. Handled reports are deleted after 12 months.
- The reported member is not notified and never sees who reported them.

**Landing page**
- Live figures from the database, top helpers, latest reviews, the grade ladder, recent open requests (no personal data), FAQ and safety advice.

**Branding**
- `public/logo-proxiclic.png` is the official logo (its emblem is cropped into the browser icons `src/app/icon.png` and `src/app/apple-icon.png`). `src/components/layout/Logo.tsx` holds a vector version of the emblem for the header.

All appointment times are entered and displayed in the Europe/Paris time zone, wherever the server runs.

## Project structure

```
drizzle/                  SQL migrations (generated)
scripts/                  database commands (npm run db:…); demo/ holds the sample data and fictional images
src/
  actions/                Server Actions, everything that writes: auth, account, profile, requests, bookings, messages, reviews, reports, admin
  app/
    (auth)/               connexion, inscription, forgotten password
    (app)/                signed-in area: demandes, mes-demandes, rendez-vous, messages, profil, admin
    (simple)/             simplified view for clients: mon-espace, mon-compte
    aidants/[id]/         public helper profile with all reviews
    signaler/             report a profile, a conversation, a review or a request
    api/                  JSON endpoints: chat polling, unread count, cities, photos, assistant, data export, daily purge
    page.tsx              public landing page
  components/             UI, one folder per topic (ui, layout, home, account, requests, bookings, messages, reviews, reports, simple…)
  data/                   official list of French municipalities (Etalab, MIT), rebuilt with scripts/build-communes.ts
  db/                     Drizzle schema and database client
  lib/                    queries, business rules and helpers: auth, session, validation, formatting, constants, rate limiting
  proxy.ts                Content-Security-Policy
```

## Security

- Passwords are hashed with bcrypt (cost 12) and never leave the server; the hash is excluded from every user object passed to the UI.
- Sessions are HS256-signed JWTs in an `HttpOnly`, `SameSite=Lax` cookie (also `Secure` in production), valid for 7 days.
- Every server action and API route re-checks the session, the user's role and ownership of the record before reading or writing. Requests, bookings and conversations belonging to other members return a 404.
- All input is validated with Zod on the server; the database is only reached through Drizzle's parameterised queries.
- Login attempts are rate-limited (5 per 15 minutes per e-mail and IP, 20 per hour per e-mail, 50 failures per hour per IP), with a constant-time path and an identical error message for unknown e-mails. Registration, message sending, password changes and the assistant are rate-limited too. Counters live in the `rate_limits` table, so the limits hold across serverless instances.
- Passwords need 12 characters including a letter and a digit (CNIL recommendation 2022-100).
- Session tokens carry `users.session_version`: changing the password bumps it and signs out every other device.
- Server Actions are protected against cross-site requests by Next.js' origin check. `src/proxy.ts` sets a nonce-based Content-Security-Policy; `next.config.ts` sets HSTS, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy`.
- The assistant route rejects cross-site calls, masks e-mails, phone numbers and long digit sequences before calling Groq, sends only the question and the last 5 exchanges, and caps Groq calls per day (`GROQ_DAILY_LIMIT`).

### Legal and privacy (RGPD)

- `/mentions-legales`, `/confidentialite`, `/cgu` and `/accessibilite`, linked from every footer. Editor details come from `LEGAL_*` environment variables (see `.env.example`), never from the public repository.
- Sign-up requires accepting the terms (`users.terms_accepted_at`). Helpers must be at least 18.
- Members can download their data as JSON and delete their account (profile page, or `/mon-compte` in the simple view).
- `npm run db:purge` applies the retention periods (inactive accounts after 3 years, cancelled requests after 12 months); run it daily.
- While demo accounts (`@example.fr`) exist, a banner warns that members and reviews are fictitious.

See `DEPLOIEMENT.md` (French) for the production checklist: Vercel, Contabo VPS, nginx, backups.

### Known limits

- E-mail verification and password reset need a Brevo account (`BREVO_API_KEY`, `EMAIL_FROM`). Without it no e-mail is sent, so new members cannot publish or offer help, a forgotten password cannot be changed, and nobody is notified of proposals, cancellations or messages.
- A helper's age and city are declared, not verified.

## Accessibility

Designed for senior users and WCAG 2.1 AA, with AAA contrast for body text:

- 18 px base font size for visitors and *demandeurs* (16 px for helpers), Atkinson Hyperlegible typeface, generous line height.
- Buttons, links and form controls are at least 48 px tall.
- Brand palette: burgundy `#8B0000` for primary actions (about 10:1 on white), soft pink `#FADADD` for surfaces, near-black text on light backgrounds.
- Status is never conveyed by colour alone: badges and notices always carry a text label.
- Semantic landmarks, a skip link, visible keyboard focus, labelled form fields with errors linked through `aria-describedby`, and live regions for notices and new chat messages.
- The booking dialog uses the native `<dialog>` element (focus trap, Escape to close).
- Respects `prefers-reduced-motion`.

## Notes

- `AGENTS.md` is generated by `next dev` (guidance for AI coding assistants about this Next.js version). Set `agentRules: false` in `next.config.ts` to turn it off.
