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
