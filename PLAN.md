# The Confession Room // BBS Node 01 — Implementation Plan

> **Blueprint Source:** [`the_confession_room_crt_phosphor_bbs_terminal.html`](./the_confession_room_crt_phosphor_bbs_terminal.html)  
> **Concept:** An anonymous digital bulletin board (`BBS NODE 01`) where a SysOp/Admin broadcasts discussion topics, visitors transmit anonymous confession slips, and everyone can read and react—no accounts, no profiles, no social graph.  
> **Aesthetic:** P31 Phosphor CRT BBS Terminal (`#020603` pitch-black CRT base, `#050F07` panel, `#39FF14` glowing phosphor green, `#24A148` emerald secondary text, `#134E24`/`#1A5C2A` forest borders, `#FFB000` amber locks/warnings, `#FF4444` alert red, `VT323` display headlines + `Share Tech Mono` / `Courier Prime` body, toggleable CRT scanlines & flicker, `2400 BAUD` modem header/footer, and `1–4` keyboard menu navigation).

---

## 1. Current Workspace Setup (Completed)

The Next.js project in `d:\projects\pc-chat` is configured with **Drizzle ORM** on top of **Supabase PostgreSQL** and styled to match the CRT Phosphor BBS blueprint:

- **Framework:** Next.js `16.5.1` (App Router, `src/` directory, TypeScript, ESLint, `cacheComponents: true`, `partialPrefetching: true`)
- **UI & CRT Design System:** Tailwind CSS v4 + `shadcn/ui` (`base-nova` preset)
  - `src/app/layout.tsx` — Self-hosted `Share_Tech_Mono`, `Courier_Prime`, and `VT323` fonts + `.crt-vignette` & `.crt-scanlines` overlays
  - `src/app/globals.css` — P31 Phosphor CRT CSS tokens, glow shadows, `.btn-term*` classes, `.bbs-cursor` / `.node-dot` animations, and custom CRT scrollbar
  - `src/components/bbs/bbs-shell.tsx` — Top modem bar (`ONLINE`, `CARRIER DETECT: 2400 BAUD`, `[CRT SCANLINES: ON/OFF]`), ASCII box-drawing masthead, `[1]–[4]` BBS main menu, and bottom privacy manifesto + live clock + local `anon_...` session hash preview
  - `src/app/page.tsx` — CRT BBS setup shell previewing `★ QUESTION OF THE WEEK ★` and `CURRENT DISCUSSIONS`
- **ORM & Supabase PostgreSQL Layer:** `drizzle-orm`, `postgres` (`postgres-js`), `drizzle-kit`, `zod`
  - `drizzle.config.ts` — Configured with `dialect: "postgresql"`, `entities.roles.provider: "supabase"`, and migrations output under `supabase/migrations`
  - `src/db/schema.ts` — Drizzle schema for `topics`, `opinions`, `reactions`, and `reports`, including relations, indexes, check constraints, and native Supabase `pgPolicy` + `.enableRLS()`
  - `src/db/index.ts` — Server-only singleton Drizzle client (`getDb()`) using `postgres(DATABASE_URL, { prepare: false })` for Supabase PgBouncer Transaction Pooler compatibility
  - `supabase/migrations/0000_slow_bullseye.sql` — Generated initial SQL migration from `src/db/schema.ts`
  - `src/types/database.ts` — Inferred Drizzle models + view-model types (`TopicWithCount`, `OpinionWithReactions`)
  - `src/lib/supabase/client.ts` — Optional read-only Supabase browser client (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  - `package.json` — Added `db:generate`, `db:migrate`, `db:push`, and `db:studio` scripts
  - `.env.example` — Environment template for `DATABASE_URL`, `DIRECT_URL`, optional `NEXT_PUBLIC_SUPABASE_*`, SysOp auth, and rate-limit salt

---

## 2. Next.js 16 Architecture Notes

Because `next.config.ts` enables `cacheComponents: true` and `partialPrefetching: true`:

1. **Dynamic Data Boundaries:** Server Components querying live PostgreSQL rows via Drizzle (`getDb()`) or request-time APIs (`cookies()`, `headers()`) will be wrapped inside `<Suspense fallback={...}>` so the CRT masthead and shell prerender immediately, or cached with `'use cache'` + `cacheTag(...)` and invalidated via `revalidateTag` / `updateTag` on writes.
2. **SysOp Route Protection (`src/proxy.ts`):** Next.js 16 uses `src/proxy.ts` (`export function proxy(request: NextRequest)`) instead of `middleware.ts` for optimistic `/admin/*` cookie checks, backed by strict server-side HMAC verification inside every `/api/admin/*` Route Handler and admin Server Component.
3. **Async Route Params:** Dynamic routes (`/topics/[id]`, `/api/topics/[id]`) unwrap `params` via `await params`.

---

## 3. Drizzle Schema & Privacy Model (`src/db/schema.ts`)

| Table | Key Columns | Purpose & Constraints |
| --- | --- | --- |
| `topics` | `id`, `topicNumber`, `title`, `description`, `status` (`active` \| `closed`), `isFeatured`, `createdAt`, `expiresAt` | Admin-broadcast topics; `isFeatured` powers `★ QUESTION OF THE WEEK ★`. |
| `opinions` | `id`, `topicId` (FK), `slipCode` (`#ANON-XXXX`), `content` (3–500 chars), `createdAt`, `isApproved` | Anonymous confessions; 500-byte packet limit matches the terminal composer. |
| `reactions` | `id`, `opinionId` (FK), `reactionType` (`relate` \| `real` \| `deep`), `anonymousToken`, `createdAt` | Unique index `(opinion_id, reaction_type, anonymous_token)` prevents duplicate votes without accounts. |
| `reports` | `id`, `opinionId` (FK), `reason`, `anonymousToken`, `status` (`pending` \| `reviewed` \| `dismissed`), `createdAt` | Stores flagged slips (`Doxxing`, `Spam/Bot`, `Harassment`, `Off-Topic`) for SysOp review. |

**Security & RLS Rules:**
- RLS enabled on all 4 tables via `.enableRLS()`.
- `anon` and `authenticated` roles can only `SELECT` public `topics` and approved `opinions` (`is_approved = true`).
- `reactions` and `reports` have zero public policies, keeping `anonymous_token` and report queues private from PostgREST.
- All writes, reaction toggles, and SysOp moderation queries execute exclusively on the server via Drizzle (`getDb()`), using `db.transaction(...)` for atomic operations (such as pinning a single Question of the Week or purging a flagged opinion).

---

## 4. Planned Routes & Backend Endpoints

### Frontend Routes (`src/app/`)

| Route | BBS Menu Mapping | Purpose |
| --- | --- | --- |
| `/` | `[1] ACTIVE_TOPICS` | `★ QUESTION OF THE WEEK ★` hero card + active `CURRENT DISCUSSIONS` feed + archive CTA. |
| `/topics` | `[2] ALL_ARCHIVES` | `ALL DISCUSSIONS & ARCHIVES` listing both `[OPEN]` and `[CLOSED]` threads + `<- CD ..` return link. |
| `/topics/weekly` | `[3] ★_WEEKLY_PROMPT` | Resolves directly to the currently featured active Question of the Week discussion. |
| `/topics/[id]` | Thread view | Topic header terminal box, locked banner (`[CLOSED]` / expired) OR `TRANSMIT ANONYMOUS CONFESSION` composer (500-byte counter + honeypot), LIFO `#ANON-XXXX` slip feed, `[+1 RELATE]` / `[! REAL]` / `[? DEEP]` reaction toggles, and CRT Report Modal (`[ESC]` / `[! FLAGGED]`). |
| `/admin` | `[4] SYSOP_ADMIN` | SysOp passcode lock screen (`[LOCKED]`) → SysOp Control & Moderation Console (3-card stats grid, `+ BROADCAST NEW DISCUSSION TOPIC` form, `MODERATION & FLAGGED QUEUE`, `MESSAGE BASE DIRECTORY CONTROL`). |
| `/admin/topics/new` | Dedicated route | Focused topic creation screen reusing the same creation form/API as `/admin`. |
| `/admin/moderation` | Dedicated route | Focused flagged-slip moderation view reusing the same moderation queue/API as `/admin`. |

### API Route Handlers (`src/app/api/`)

| Endpoint | Methods | Auth & Guardrails |
| --- | --- | --- |
| `/api/topics` | `GET`, `POST` | `GET` public topics + opinion counts (via Drizzle SQL aggregation); `POST` SysOp-only + Zod validation + transactionally clears previous `isFeatured` when pinning QOTW. |
| `/api/topics/[id]` | `GET`, `PATCH`, `DELETE` | `GET` topic + approved opinions + reaction counts; `PATCH` SysOp-only (`status`, `isFeatured`, `expiresAt`); `DELETE` SysOp-only. |
| `/api/topics/[id]/opinions` | `POST` | Public; enforces topic is `active` & unexpired, rejects filled honeypot (`website_url`), enforces per-topic 5s cooldown & 3/min limit (`getTopicRateLimitKey`), strips HTML/control chars, inserts via Drizzle returning `#ANON-XXXX`. |
| `/api/opinions/[id]/reactions` | `POST` | Public; toggles `relate` / `real` / `deep` for `(opinionId, reactionType, anonymousToken)` via Drizzle conflict/delete handling with rate limiting. |
| `/api/opinions/[id]/report` | `POST` | Public; deduplicates per `(opinionId, anonymousToken)` or rate-limits and writes to `reports` via Drizzle. |
| `/api/admin/session` | `POST`, `DELETE` | `POST` verifies `ADMIN_PASSWORD` (`crypto.timingSafeEqual`) and sets HMAC-SHA256 HTTP-only cookie (`confession_sysop`); `DELETE` clears cookie. |
| `/api/admin/moderation` | `GET`, `PATCH`, `DELETE` | SysOp-only; fetches pending reports + recent slips via Drizzle relations/joins, dismisses flags, hides (`isApproved = false`), or deletes opinions atomically. |

---

## 5. Interactive Terminal UX & Security Safeguards

1. **Authentic CRT Terminal UX:**
   - Persistent `tcr_crt_scanlines` toggle in `localStorage` (`[CRT SCANLINES: ON/OFF]`).
   - Classic `1`–`4` global keyboard navigation shortcuts (disabled while typing inside `INPUT`, `TEXTAREA`, or `SELECT`) + `Escape` to close modals.
   - Custom CRT Toast Stack (`[ * BBS_MSG ]`, `[ ✓ ACK_OK ]`, `[ ! SYS_ERR ]`) replacing native browser alerts.
   - Local `tcr_anonymous_token_v1` (`anon_<12-hex>`) persisted in `localStorage` for reaction/report deduplication without accounts.
2. **SysOp Security:**
   - Never embed passcodes in client components. Verify `ADMIN_PASSWORD` strictly on the server with `crypto.timingSafeEqual` and sign session cookies with `ADMIN_SESSION_SECRET`.
3. **Spam & Abuse Prevention:**
   - IP-hashed sliding-window rate limiter (`RATE_LIMIT_SALT` + HMAC-SHA256—never stores raw IPs).
   - Hidden `website_url` honeypot field + minimum form dwell-time guard.
   - Strict plain-text sanitization and React JSX rendering (zero `dangerouslySetInnerHTML`).

---

## 6. Phased Implementation Roadmap

### Phase 1 — Security, Validation & Drizzle Data Layer
- Build `src/lib/admin-auth.ts`, `src/proxy.ts`, `src/lib/rate-limit.ts`, `src/lib/sanitize.ts`, and `src/lib/validators.ts`.
- Build Drizzle query/service modules (`src/lib/data/topics.ts`, `src/lib/data/opinions.ts`, `src/lib/data/moderation.ts`) with automatic expiry checks (`expiresAt <= now()`).
- Build `src/lib/anonymous-token.ts` and CRT Toast Context (`src/components/bbs/toast-provider.tsx`).

### Phase 2 — Public Directory & Archive (`/`, `/topics`, `/topics/weekly`)
- Upgrade `src/components/bbs/bbs-shell.tsx` to use real Next.js `<Link>` routes, active state highlighting, live pending report count badge, and `1`–`4` keyboard shortcuts.
- Build `src/components/topics/topic-card.tsx` and `src/components/topics/qotw-banner.tsx`.
- Wire `/`, `/topics`, and `/topics/weekly` to Drizzle queries inside `<Suspense>` boundaries.

### Phase 3 — Topic Thread, Confession Composer & Reactions (`/topics/[id]`)
- Build `POST /api/topics/[id]/opinions`, `POST /api/opinions/[id]/reactions`, and `POST /api/opinions/[id]/report`.
- Build `OpinionComposer` (500-byte live counter, honeypot, locked `[CLOSED]` state), `OpinionSlipCard` (`#ANON-XXXX`, `[+1 RELATE]`, `[! REAL]`, `[? DEEP]`), and `ReportSlipModal` (`[01]`–`[04]` violation codes + `[ESC]`).

### Phase 4 — SysOp Console & Topic Lifecycle (`/admin`, `/admin/topics/new`)
- Build `POST / DELETE /api/admin/session`, `POST /api/topics`, and `PATCH / DELETE /api/topics/[id]`.
- Build `/admin` SysOp login terminal + full control console (3-card stats, broadcast topic form, directory control `[SET QOTW]` / `[CLOSE TOPIC]` / `[REOPEN TOPIC]`) plus `/admin/topics/new`.

### Phase 5 — Moderation Queue & Polish (`/admin/moderation`)
- Build `GET / PATCH / DELETE /api/admin/moderation` and wire the flagged queue in `/admin` and `/admin/moderation` (`[✓ APPROVE / CLEAR FLAG]`, `[✕ PURGE / DELETE SLIP]`).
- Add `src/db/seed.ts` (optional Drizzle seed script matching the prototype's initial threads), CRT loading skeletons, `not-found.tsx`, and `error.tsx`.

### Phase 6 — Verification & Deployment
- Run `npm run lint`, `npx tsc --noEmit`, `npx drizzle-kit check`, and `npm run build`.
- Apply migrations to Supabase (`npm run db:migrate` or `npm run db:push`) and deploy to Vercel with `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `RATE_LIMIT_SALT`.
