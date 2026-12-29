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
- Phase 4a done: `/report/new` saves a report (title, category, description,
  suburb, map pin) through the `create_report` database function. Not yet
  built: photos (4b) and an address search.
- Next, after approval: Phase 4b, photo upload (private bucket, moderator review).
- Later: map (5), dashboards and admin (7, 8).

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
`docs/DEVELOPMENT_GUIDE.md`, `docs/PRODUCT_BRIEF.md`.
