# CivicPulse

A community platform for reporting and tracking infrastructure and service
delivery problems, initially for South African communities.

CivicPulse is independent. It is not affiliated with any municipality or
government department.

**Current state: Phase 2.** The interface runs on invented demo data. There is
no database, login, reporting form or map yet.

## Run it

Requires Node 26.

    npm install
    npm run dev

Then open http://localhost:3000. No environment variables are needed yet.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run check` | Lint, type check and unit tests |
| `npm run build` | Production build |
| `npm run db:push` | Apply migrations to the linked Supabase project |
| `npm run db:types` | Regenerate database types |
| `npm run db:seed -- --confirm-dev` | Demo accounts and reports (dev only) |
| `npm run db:verify -- --confirm-dev` | Try forbidden actions; all must fail |

## Documentation

- [Product brief](docs/PRODUCT_BRIEF.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Folder structure](docs/FOLDER_STRUCTURE.md)
- [Database](docs/DATABASE.md)
- [Development guide](docs/DEVELOPMENT_GUIDE.md)
