@AGENTS.md

# CivicPulse: working notes

Independent South African platform for reporting local service problems.
Keep this file short, and update "Current state" when a phase changes.

## How to work with the owner

- They are a React developer who wants to maintain this alone: explain files and
  decisions.
- Work in phases and get approval before starting the next one.

## Rules

- Never claim or imply a government or municipal connection, and never invent
  official data or responses. The owner has called it a "government app"; no
  government client has been confirmed, so keep the independence disclaimer.
- Enforce security in the database (RLS, grants, functions), not only in the app.
- `src/app/` is routing only. Feature code goes in `src/features/<name>/`.
- Data access goes through `queries.ts` in each feature.
- Change the schema with a new migration; never edit an applied one.
- Never print or commit values from `.env.local`.

## Current state (2026-12-29)

- Phase 2 (design, public pages) done.
- Phase 3 done: public pages read from Supabase; register, log in, password
  reset and profile work; `/account`, `/dashboard`, `/report/new` need a login.
- The data is invented seed data, so `test-data-banner.tsx` stays for now.
- Not tested: the password reset email round trip.
- Phase 4 done: `/report/new` saves a report (title, category, description,
  suburb, map pin, up to 3 photos). Photos are re-encoded on the server, kept
  in a private bucket and shown only once approved. No address search yet.
- Photo approval and moderation are in the staff area (Phase 8).
- Phase 5 done: `/map` shows public reports as clustered pins, filtered by
  category and status (`features/map/`); shared MapLibre setup in `lib/map/`.
- Phase 6 done: "I see this too" confirmations (`features/confirmations/`),
  the reporter can reopen a resolved report (`features/status/`), and each
  status has a plain-language meaning. All rules were already in the database.
- Phase 7 done: `/dashboard` ("My reports") shows a resident their own reports,
  counts, photo review state, moderator notes and the reports they confirmed
  (`features/dashboard/`).
- Phase 8 done: staff area at `/staff` (`features/staff/`, `features/flags/`):
  overview counts, report queue, status changes with a required source note,
  hide/unhide, photo approval, flags, and (admins) roles, suspension and an
  audit log. Staff rules live in the database (migration `20261230100000`).
- The first administrator is still made by SQL (`scripts/make-admin.sql`); the
  seed `admin@` and `mod@` accounts have roles.
- Phase 9 done: staff analytics at `/staff/analytics` (`staff_analytics()` in
  migration `20261231100000`), strict nonce CSP and security headers
  (`lib/security/`, `proxy.ts`), HttpOnly cookies, faster report pages, FK indexes,
  flag daily limit, extra tests (`e2e/security.spec.ts`, `e2e/reports.spec.ts`,
  `db:verify` covers staff functions). Accepted advisor findings: `docs/DATABASE.md`.
- Phase 10 done (preparation only; nothing is deployed): `docs/DEPLOYMENT.md`,
  `.env.example`, `SHOW_TEST_DATA_BANNER`, robots/sitemap/health, CI audit step,
  updated privacy draft. Launch steps are the user's (see the checklist there).
- All ten phases are complete. Next work is launch: the user's decisions on
  region, operator, moderators and domain.

## Commands

`npm run check`, `npm run build`, `npm run test:e2e`, `npm run db:push | db:types | db:seed | db:verify`
(the last two need `-- --confirm-dev`).

## Gotchas

- Run tests from PowerShell. Vitest failed when run from Git Bash on Windows.
- Supabase CLI commands need `--remote`; they target local by default.
- The only Supabase project is labelled "production" and holds the seed data.
- The installed Edge is too old for Tailwind 4; check the UI in Chrome.

## Docs to read only when needed

`docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `docs/FOLDER_STRUCTURE.md`,
`docs/DEVELOPMENT_GUIDE.md`, `docs/DEPLOYMENT.md`, `docs/PRODUCT_BRIEF.md`.
