# Architecture

Next.js 16 (App Router), TypeScript, Tailwind CSS 4, shadcn/ui. Supabase is
planned and not yet connected.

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
      -> demo-data.ts           (replaced by Supabase in Phase 3)
      -> ReportCard             rendered on the server to HTML

Pages never import `demo-data.ts`; ESLint blocks it. That keeps the switch to
Supabase inside `queries.ts`.

## Server and Client Components
Everything is a Server Component except where the browser is needed:
- `components/layout/main-nav.tsx` reads the current path.
- `app/error.tsx` must be a Client Component.

## Planned for later phases
- Writes through Server Actions, then database functions for multi-step changes.
- `src/proxy.ts` refreshes sessions. It is not the authorisation boundary.
- The database enforces security with RLS, because the publishable key lets
  anyone call it directly.

## Notes
- Cache Components is off, to keep data fetching easy to reason about.
- ESLint stays on 9 and TypeScript on 6.0 because Next's lint plugins do not
  yet support newer majors. ESLint 9 is no longer maintained: upgrade when the
  plugins allow it.
