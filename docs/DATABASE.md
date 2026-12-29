# Database

Supabase PostgreSQL with PostGIS. Everything is defined in
`supabase/migrations/` (apply with `npm run db:push`). Status: **applied** to the
hosted project. `db:seed` and `db:verify` (19 checks) passed on 2026-12-16.

| File | Contains |
|---|---|
| `20261207100000_core_tables.sql` | Types, tables, indexes, categories, default settings |
| `20261207100100_rules_and_functions.sql` | Triggers and the three public functions |
| `20261207100200_security_policies_and_views.sql` | Grants, RLS policies, public views |

## Why the database enforces the rules
The project URL and publishable key are visible in every browser, so anyone can
call the database directly, skipping our Next.js code. Zod and Server Actions
give good error messages, but **only the database is a security boundary**.

Two layers guard each table: **grants** (which roles may touch it, which
columns) and **RLS policies** (which rows). RLS with no matching policy returns
nothing, so a mistake fails closed.

## Tables
| Table | Represents | Notes |
|---|---|---|
| `profiles` | One per account | Created by a trigger on sign-up. Email stays in `auth.users` |
| `user_roles` | Moderators and admins | Residents have no row. Separate from `profiles` so profile edits can never touch roles |
| `categories` | Issue categories | A table, so a new category is one insert |
| `reports` | A reported problem | `location` is PostGIS `geography(Point, 4326)` with a spatial index. `number` gives the short code `CP-1001` |
| `report_images` | Photo records | Files live in the private `report-photos` bucket. Public only when `review_state = approved`. Max 3 per report |
| `report_confirmations` | "I see this too" | Primary key `(report_id, user_id)` blocks duplicates |
| `report_updates` | Timeline | Append-only. Written only by functions |
| `report_flags` | Content complaints | Staff read only |
| `app_settings` | Single row of limits | Threshold 3, reopen window 30 days, 5 reports/day, 30 confirmations/day |
| `audit_log` | Sensitive staff actions | Role changes |

Relationships: a user has one profile and at most one role; a user writes many
reports; a report has many images, confirmations, updates and flags; a category
has many reports. Deleting an account keeps its reports (`reporter_id` becomes
null) and removes its confirmations.

## Who can do what
| | Visitor | Resident | Moderator | Admin |
|---|---|---|---|---|
| Read public reports (view) | yes | yes | yes | yes |
| Read private `reports` table | no | own | all | all |
| Create a report | no | `create_report()` | same | same |
| Confirm / un-confirm | no | not own, once each | same | same |
| Change status | no | reopen own resolved report, within 30 days | allowed transitions | same |
| Flag a report | no | yes | yes | yes |
| Read flags | no | no | yes | yes |
| Resolve a flag | no | no | `resolve_flag()` | same |
| Approve or reject a photo | no | no | `review_photo()` | same |
| Hide or show a report | no | no | `set_report_hidden()`, reason required | same |
| Staff overview numbers | no | no | `staff_overview()` | same |
| Analytics numbers | no | no | `staff_analytics()` | same |
| Flag reports | no | up to 10 a day | same | same |
| Assign roles | no | no | no | `set_user_role()`, never on self |
| Suspend or restore an account | no | no | no | `set_user_suspended()`, never on self |
| Read roles and the audit log | no | own role only | own role only | all |

Direct inserts, updates and deletes on `reports`, `report_updates`, `report_images`,
`user_roles` and `audit_log` are not granted to anyone. They change only through
functions, and every staff function writes an `audit_log` entry and re-checks the
caller's role.

## Public views
`public_reports`, `public_report_images`, `public_report_updates` list only safe
columns (never `reporter_id`). They run with the owner's rights on purpose, so
**each view's `WHERE` clause is its security boundary**. Supabase's security
advisor flags this; it is intentional. Pages read these views, not the tables.

## Status lifecycle
Defined in `private.status_transition_allowed()`. The TypeScript copy in
`src/features/status/rules.ts` must match (a test will check this).

| From | To | By |
|---|---|---|
| submitted | under_review, rejected | staff |
| submitted, under_review | community_confirmed | system, at the confirmation threshold |
| under_review | acknowledged, rejected | staff |
| community_confirmed | acknowledged, rejected | staff |
| acknowledged | in_progress, resolved | staff |
| in_progress | resolved | staff |
| resolved | reopened | staff, or the reporter |
| reopened | under_review, in_progress, resolved | staff |
| rejected | under_review | staff |

Staff must add a note for `acknowledged` and `rejected`, so a moderator note is
never mistaken for an official statement.

## Security-sensitive files
`supabase/migrations/*security*`, `*rules*`, `scripts/make-admin.sql`,
`SUPABASE_SECRET_KEY` in `.env.local`. Review any change to them with extra care.

## Development data
`npm run db:seed -- --confirm-dev` creates demo accounts (`*@civicpulse.test`)
and demo reports through the real functions. `npm run db:verify -- --confirm-dev`
tries forbidden actions and expects them to fail. Development projects only.
`--reset` removes the demo data.

## Making the first administrator
Register normally, then run `scripts/make-admin.sql` once with your email.

## Types
`npm run db:types` regenerates `src/types/database.ts`. Never edit it by hand.

## Security advisor findings we accepted
`supabase db advisors --remote` reports these, and each is on purpose:
- **Security definer views** (`public_reports`, `public_report_images`,
  `public_report_updates`): they run with the owner's rights so visitors can read
  only the safe columns of public rows without any access to the private tables.
- **Signed-in users can run security definer functions**: these functions
  (`create_report`, `change_report_status`, the staff functions) are the only way
  to write. Each checks the caller's identity and role itself. Visitors cannot run them.
- **Leaked password protection is off**: a Supabase dashboard setting, not a
  migration. Turn it on if the plan allows (see the launch checklist).
- **Unused indexes** on `reports` location and suburb: kept for the map and
  search, which will use them as the data grows.

Migration `20261231100000` fixed the rest: it indexed five foreign keys, merged the
two `categories` read policies into one per role, and added a limit of 10 flags
per person per day.

## Known limits
- Public pins are exact. Users are warned not to pin their home.
- The South Africa location check is a rough bounding box.
- No automatic backups on the Supabase free plan.
