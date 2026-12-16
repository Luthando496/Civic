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
        (auth)/login                           placeholder
        (resident)/report/new, dashboard       placeholders, NOT protected yet
      features/
        home/                   photos.ts (photo grid and credits), components/photo-mosaic
        reports/
          types.ts              shape of a report
          queries.ts            the only data access
          filters.ts            URL filters and pagination (+ filters.test.ts)
          demo-data.ts          invented data, delete in Phase 3
          components/           report-card, report-timeline, share-card,
                                category-icon (colours and icons per category),
                                category-chips, report-filters
        map/components/map-placeholder.tsx   stands in for the Phase 5 map
        status/
          rules.ts              status values and labels
          components/status-badge.tsx
      components/
        ui/button.tsx           from shadcn
        layout/                 header, nav, footer, demo banner
        feedback/               empty state, coming soon
      lib/
        site.ts                 name, navigation links, disclaimer
        format-date.ts  utils.ts

## Where to change things
| I want to... | File |
|---|---|
| Change the homepage | `src/app/(public)/page.tsx` |
| Change the homepage photos | `src/features/home/photos.ts`, `public/images/home/` |
| Change navigation | `src/lib/site.ts` |
| Change report cards | `src/features/reports/components/report-card.tsx` |
| Change filtering or page size | `src/features/reports/filters.ts` |
| Add a demo category | `src/features/reports/demo-data.ts` |
| Rename a status | `src/features/status/rules.ts` |
| Change status colours | `src/features/status/components/status-badge.tsx` |
| Change brand colours, fonts or radius | `src/app/globals.css` (`--primary`, `--cta`, `--ink`) |
| Change a category's icon or colour | `src/features/reports/components/category-icon.tsx` |
| Change the amber button style | `src/components/ui/button.tsx` (`cta` variant) |
| Change the report timeline look | `src/features/reports/components/report-timeline.tsx` |

## Feature locations
| Feature | State |
|---|---|
| Public list and detail | Built, on demo data |
| Status display and timeline | Display only, on demo data |
| Authentication, profiles, reporting form, image upload, map, confirmations, dashboards, analytics, administration | NOT IMPLEMENTED |

No validation schemas or database tables exist yet.

`(list)` is a route group so the loading skeleton wraps only the list. Wrapping
the detail page too would send status 200 before `notFound()` could send 404.
