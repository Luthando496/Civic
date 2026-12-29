# CivicPulse

Residents record problems in their area (water leaks, power outages, potholes,
dumping, broken streetlights), neighbours confirm them, and everyone can follow
what happens next. Built initially for South African communities.

> CivicPulse is an independent community platform. It is not affiliated with any
> municipality or government department. Confirmations are community evidence,
> not official verification.

## Why

People report service problems and rarely learn what happened to the report.
CivicPulse keeps a public record: each report has a reference code, a location,
a status and a timeline of every change.

## How a report moves

1. A resident submits a title, category, description and map location.
2. It is public straight away. Photos wait for moderator review.
3. Other residents confirm it, once each and never their own. Three
   confirmations (the default) mark it **Community confirmed**.
4. The status then moves through acknowledged, in progress and resolved, or
   the report is rejected. A resolved report can be reopened within 30 days.

## Who can do what

| Role | Can |
|---|---|
| Visitor | Read public reports |
| Resident | Submit reports, confirm others' reports, track their own |
| Moderator | Review reports and photos, change statuses |
| Administrator | Manage users, roles and settings |

## What works today

The project is built in phases, and this is an early one.

| Area | State |
|---|---|
| Home page, report list, report detail | Built, reading from Supabase |
| Database, security rules, seed data | Done |
| Register, log in, password reset, profile | Built |
| Report form (text and map pin) | Built |
| Photo upload, with moderator approval | Built |
| Map page (clustered pins, filters, popups) | Built |
| Confirmations ("I see this too") and reopening a resolved report | Built |
| Resident dashboard ("My reports") | Built |
| Moderator and admin screens (queue, status, hide, photos, flags, roles, audit log) | Built |
| Staff analytics (weekly reports, category, area, status, age, recurring problems) | Built |
| Security review, strict content security policy, performance fixes | Done |

## Built with

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Supabase (Postgres,
PostGIS, Auth, Storage), MapLibre, Vitest and Playwright. Recharts is
planned.

## Run it

Requires Node 26 and a Supabase project (see below). Set the URL and
publishable key in `.env.local`, then:

    npm install
    npm run dev

Open http://localhost:3000. Putting it online is covered step by step in
`docs/DEPLOYMENT.md`; `.env.example` lists every variable.

The styling needs Chrome or Edge 111+, Safari 16.4+ or Firefox 128+.

## Set up the database

Needed only if you use your own Supabase project.

1. Copy `.env.example` to `.env.local` and fill it in. Never commit that file.
2. Sign in and link the project:

        npx supabase login
        npx supabase link --project-ref <your-project-ref>

3. Create the tables, then add demo data and test the security rules:

        npm run db:push
        npm run db:seed -- --confirm-dev
        npm run db:verify -- --confirm-dev

The seed creates test accounts and invented reports. Use it on a development
project only. It stops if the project already has reports.

Password reset and email confirmation need Supabase to send mail. Its built-in
sender only reaches your project team, so set up your own SMTP service before
launch, and add your site's address under Authentication, URL Configuration.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run check` | Lint, type check and unit tests |
| `npm run build` | Production build |
| `npm run test:e2e` | Browser tests (needs Chrome and all of `.env.local`) |
| `npm run db:push` | Apply migrations to the linked Supabase project |
| `npm run db:types` | Regenerate database types |
| `npm run db:seed -- --confirm-dev` | Demo accounts and reports |
| `npm run db:verify -- --confirm-dev` | Try forbidden actions; all must be refused |

## Where things live

| Folder | Holds |
|---|---|
| `src/app/` | Routes only |
| `src/features/` | One folder per feature: screens, data access, rules |
| `src/components/`, `src/lib/` | Shared pieces |
| `supabase/migrations/` | Tables, functions and security policies |
| `scripts/` | Seed, security check and admin setup |

## Security in one paragraph

The browser can call the database directly with the public key, so the database
enforces the rules itself with grants and row-level security. The app's checks
only give friendlier messages. Public pages never expose who wrote a report.
Every page also sends a strict content security policy (a fresh nonce per request)
and other protective headers, and the login cookies are HttpOnly.

## More

- [Product brief](docs/PRODUCT_BRIEF.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Folder structure](docs/FOLDER_STRUCTURE.md)
- [Database](docs/DATABASE.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
- [Deployment guide](docs/DEPLOYMENT.md)
