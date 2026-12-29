# Architecture

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, shadcn/ui and Supabase.
Public pages and accounts use Supabase.

## Layers
| Layer | Responsibility |
|---|---|
| `src/app` | URLs and page composition |
| `src/features` | One capability each: UI, queries, rules |
| `src/components`, `src/lib` | Shared UI and helpers that know no feature |

Dependencies point downwards: `app` -> `features` -> `components` and `lib`.

## Data flow today
    /reports?status=resolved
      -> app/(public)/reports/(list)/page.tsx
      -> parseReportFilters()   features/reports/filters.ts
      -> listReports()          features/reports/queries.ts
      -> Supabase               the public_reports view, filtered and paged
      -> ReportCard             rendered on the server to HTML

Pages and components never create a Supabase client; ESLint blocks it. Rows are
shaped for the UI in `features/reports/mappers.ts`. `queries.ts` calls
`connection()`, so these pages render per request and builds need no database.

## Accounts
- `src/proxy.ts` refreshes the login cookie before pages render. It does not
  protect anything.
- Each protected page and action calls `requireUser()` in
  `features/auth/session.ts`, which verifies the token.
- Forms post to Server Actions that validate with Zod. The database still
  enforces its own rules.
- `lib/supabase/public.ts` reads public data; `server.ts` acts as the
  signed-in person.
- The header reads the login cookie, so every page renders per request.

## Submitting a report
- `features/reports/components/report-form.tsx` posts to the `createReport`
  Server Action (`features/reports/actions.ts`), which validates with
  `schema.ts` and calls the `create_report` database function. The function
  reads the reporter from the session, checks the category, the South Africa
  bounding box and the daily limit, and writes the first timeline entry.
- Photos: `features/photos/`. The browser shrinks them (`compress.ts`); the server
  re-encodes them with sharp (`process.ts`: real image check, metadata removed,
  WebP) and stores them in the private `report-photos` bucket as "pending"
  (`upload.ts`). Only the secret-key client (`lib/supabase/admin.ts`, server-only)
  can write to the bucket or sign links. `queries.ts` signs links for approved
  photos only, from the `public_report_images` view.
- `location-picker.tsx` is a client-only MapLibre map using OpenFreeMap tiles.
  MapLibre's worker file is copied to `public/maplibre/` after `npm install` by
  `scripts/copy-maplibre-worker.mjs`; without it the map shows an error.

## Community map
- `app/(public)/map/page.tsx` parses `?category=&status=` with the same
  `parseReportFilters` as the list, and `features/map/queries.ts` reads the
  `public_reports` view (newest 1000 with a position).
- `features/map/pins.ts` holds the pure parts (status groups, colours, GeoJSON)
  and is unit tested. `report-map.tsx` is the client-only MapLibre map: a
  clustered GeoJSON source, click a circle to zoom, click a pin for a card.
  The card is built with `textContent`, so a report title can never inject HTML.
- `lib/map/maplibre.ts` is the setup shared with the report form's picker.
- The map is not keyboard-explorable, so the page links to the list view with
  the same filters.

## Confirmations and status changes
- "I see this too" posts to `features/confirmations/actions.ts`, which inserts or
  deletes the person's own row in `report_confirmations` with their own login.
  Database triggers refuse confirming your own report, count them, enforce the
  daily limit, and move a report to "community confirmed" at the threshold.
- `getViewerContext` (their login, so row level security applies) tells the page
  whether the viewer owns the report or has confirmed it.
- Reopening goes through `features/status/actions.ts` to `change_report_status`,
  which checks who may do it and the time window. Moderator status changes use
  the same function and arrive with the moderator screens in Phase 8.
- `STATUS_MEANINGS` in `features/status/rules.ts` explains each status without
  claiming any official response.

## Resident dashboard
- `app/(resident)/dashboard/page.tsx` calls `requireUser`, then the queries in
  `features/dashboard/queries.ts`, which use the person's own login so row level
  security applies. Residents may read their own reports, photos (including
  pending ones) and timeline; that is how the page can show private details.
- Staff can read every report with their login, so each query also filters on
  `reporter_id = their id`. A moderator's dashboard still shows only their own.
- Counting is in `stats.ts` (pure, unit tested). The status filter and paging
  live in the URL.

## Moderator and administrator screens
- Routes live under `app/(staff)/staff/`: overview, reports (queue and a
  moderation page per report), photos, flags, and for administrators users and
  the audit log. The code is in `features/staff/`.
- Every page and action starts with `requireStaff()` (`features/staff/session.ts`).
  A layout does not re-run between pages, so it never does the check. Residents
  get the normal "not found" page, so the area does not announce itself.
- That check only decides what to show. The real rules are database functions
  (migration `20261230100000_staff_tools.sql`): `review_photo`,
  `set_report_hidden`, `resolve_flag`, `set_user_suspended` and `staff_overview`,
  plus the earlier `change_report_status` and `set_user_role`. Each checks the
  caller's role itself and writes to `audit_log`, so a forged request from a
  resident fails there. Browser tests call the functions directly to prove it.
- Private photos are shown with short-lived signed links made by the
  secret-key client, which re-checks the staff role first.
- Residents flag reports from the public page (`features/flags/`); flags feed
  the queue.
- Status changes to "acknowledged" or "rejected" need a note saying where the
  information came from, so CivicPulse never speaks for a municipality.

## Analytics
- `/staff/analytics` (`features/staff/analytics.ts`, `components/weekly-chart.tsx`).
  Every number comes from `staff_analytics()`, a staff-only database function that
  counts the real reports (hidden ones excluded). Nothing is estimated or invented.
- The charts are plain SVG and CSS in one colour, because each shows one measure.
  Each has its numbers written out (labels, or a "View as a table" section).
- "Recurring problems" means the same category reported at least twice in the
  same suburb. It is a pattern in reports, not proof of a fault.

## Security headers
- `proxy.ts` creates a random nonce for every request and sends a content
  security policy built by `lib/security/csp.ts`: scripts only from this site or
  carrying the nonce, no framing, no plugins, and images, maps and API calls only
  from this site, Supabase and the OpenFreeMap tile server. Because of the nonce,
  all pages are rendered per request (they already were).
- It also sends nosniff, a referrer policy, a permissions policy (location only
  for this site), frame denial, and HSTS in production. `poweredByHeader` is off.
- Login cookies are HttpOnly and Secure in production.
- The "Thank you" banner after submitting shows only to the report's owner, so a
  crafted link cannot make a visitor see it.
- Browser tests (`e2e/security.spec.ts`) check the headers and that no page breaks the policy.

## Performance notes
- Pages run their independent database requests together, and the report list
  uses one request instead of two. A request from this machine to the Supabase
  project (Ireland) takes about 200 ms, so the number of round trips matters most.
  For South African users, put Supabase and Vercel in Cape Town before launch (a
  Supabase region cannot be changed later).
- MapLibre (about 1.5 MB) loads only on pages with a map.

## Server and Client Components
Everything is a Server Component except where the browser is needed:
- `components/layout/main-nav.tsx` reads the current path.
- The account forms show errors and a pending state.
- `app/error.tsx` must be a Client Component.

## Planned for later phases
- Report writes through Server Actions that call the database functions.
- The database enforces security with RLS, because the publishable key lets
  anyone call it directly.

## Notes
- Cache Components is off, to keep data fetching easy to reason about.
- ESLint stays on 9 and TypeScript on 6.0 because Next's lint plugins do not
  yet support newer majors. ESLint 9 is no longer maintained: upgrade when the
  plugins allow it.
