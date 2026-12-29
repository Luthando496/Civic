# Folder structure

Only what exists today.

    src/
      app/                      routes; folders in (brackets) are not in the URL
        layout.tsx              page shell: banner, header, footer
        error.tsx not-found.tsx globals.css
        (public)/page.tsx                      /
        (public)/reports/(list)/page.tsx, loading.tsx   /reports
        (public)/reports/[id]/page.tsx         /reports/:id
        (public)/map|privacy|guidelines        map is a placeholder
        (auth)/login, register, forgot-password, reset-password
        (resident)/account                     profile and log out
        (resident)/report/new, dashboard       signed-in only
        auth/confirm/route.ts                  where email links land
      proxy.ts                  refreshes the login cookie
      features/
        auth/                   actions, schema, session guard, forms
        profile/                profile form, query and action
        home/                   photos.ts (photo grid and credits), components/photo-mosaic
        reports/
          types.ts              shape of a report
          queries.ts            the only data access (Supabase)
          mappers.ts            database rows -> UI shapes
          filters.ts            URL filters and pagination (+ filters.test.ts)
          components/           report-card, report-timeline, share-card,
                                category-icon (colours and icons per category),
                                category-chips, report-filters
        map/components/map-teaser.tsx   link card on the list page
        status/
          rules.ts              status values and labels
          components/status-badge.tsx
      components/
        ui/button.tsx           from shadcn
        layout/                 header, nav, footer, test data banner
        forms/                  field, notice and card used by forms
        feedback/               empty state, coming soon
      lib/
        supabase/               public.ts (visitors), server.ts (signed in), env.ts
        site.ts                 name, navigation links, disclaimer
        format-date.ts  utils.ts

## Where to change things
| I want to... | File |
|---|---|
| Change the homepage | `src/app/(public)/page.tsx` |
| Change the homepage photos | `src/features/home/photos.ts`, `public/images/home/` |
| Change account form rules | `src/features/auth/schema.ts` |
| Protect a page | call `requireUser()` at the top of it |
| Change navigation | `src/lib/site.ts` |
| Change report cards | `src/features/reports/components/report-card.tsx` |
| Change filtering or page size | `src/features/reports/filters.ts` |
| Add a category | a row in the `categories` table, plus its icon below |
| Rename a status | `src/features/status/rules.ts` |
| Change status colours | `src/features/status/components/status-badge.tsx` |
| Change brand colours, fonts or radius | `src/app/globals.css` (`--primary`, `--cta`, `--ink`) |
| Change a category's icon or colour | `src/features/reports/components/category-icon.tsx` |
| Change the amber button style | `src/components/ui/button.tsx` (`cta` variant) |
| Change the report timeline look | `src/features/reports/components/report-timeline.tsx` |

## Feature locations
| Feature | State |
|---|---|
| Accounts and profiles | Built |
| Report form with map pin and photos | Built |
| Community map (`features/map/`) | Built |
| Public list and detail | Built, reading from Supabase |
| Confirmations (`features/confirmations/`) | Built |
| Status display, timeline, reopen (`features/status/`) | Built; moderators change status in Phase 8 |
| Resident dashboard (`features/dashboard/`) | Built |
| Staff area (`features/staff/`, `features/flags/`) | Built |
| Analytics (`features/staff/analytics.ts`, `/staff/analytics`) | Built, staff only |
| Security headers (`lib/security/csp.ts`, `proxy.ts`) | Built |
| Deployment: `robots.ts`, `sitemap.ts`, `api/health`, `docs/DEPLOYMENT.md` | Built |

Browser tests are in `e2e/`. Database tables are in `supabase/migrations/`.

`(list)` is a route group so the loading skeleton wraps only the list. Wrapping
the detail page too would send status 200 before `notFound()` could send 404.
