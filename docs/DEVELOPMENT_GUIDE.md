# Development guide

## Before you finish a change
    npm run check
    npm run build

## Add a page
Create `src/app/(group)/your-path/page.tsx`. Keep it to composition: fetch
through a feature's `queries.ts` and render feature components.

## Add a feature
Create `src/features/<name>/` with only the files it needs:
`components/`, `queries.ts` (reads), `actions.ts` (writes), `schema.ts`
(validation), `rules.ts` (pure logic).

## Conventions
- Files `kebab-case`, components `PascalCase`, functions `camelCase`.
- Import across folders with `@/`; use `./` or `../` inside a feature.
- Server Components by default; explain every `"use client"` in a comment.
- Treat URL parameters and form input as untrusted.
- Tests sit beside the code as `*.test.ts`.

## Checks
`npm run check` (lint, types, unit tests), `npm run test:e2e` (browser tests; they create and delete their own test users), and `npm run db:verify -- --confirm-dev` (the database refuses what it should). Run `npm audit --omit=dev` and `supabase db advisors --remote` before a release.

## Not set up yet
Playwright end-to-end tests arrive with the first real user journey (Phase 3).
Database tests arrive with the database.

## Browser support
Tailwind CSS 4 needs Chrome or Edge 111+, Safari 16.4+ or Firefox 128+. Older
browsers show the pages unstyled. Edge 92, for example, does.

## Visual design
Direction: warm paper background, deep-teal ink, amber for the main action,
a colour and icon per category, large rounded cards. Inspired by the UX Pilot
mockups. Fonts: Bricolage Grotesque (headings) and Plus Jakarta Sans (text).
Colours are tokens in `src/app/globals.css`; use `bg-cta`, `bg-ink`,
`text-primary` instead of hard-coded colours.
