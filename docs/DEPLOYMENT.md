# Deployment guide

How to put CivicPulse on the internet, and what to check before real people use
it. The app runs on **Vercel** (the website) and **Supabase** (database, logins
and photo storage). Read this top to bottom once, then use the checklist at the end.

Things only you can do are marked **You**. Everything else is already in the code.

## 1. Decisions to make first

| Decision | Why it matters |
|---|---|
| **Region** | The current Supabase project is in Ireland, about 200 ms per request from South Africa. A Supabase region cannot be changed later. For South African users, make a **new** project in Cape Town (`af-south-1`) and put Vercel's function region in Cape Town (`cpt1`) too. |
| **Who operates it** | The privacy notice needs a named operator and contact details. Do not launch with the draft text. |
| **Who moderates** | Photos stay hidden until a moderator approves them, so someone must check the queue regularly. |
| **Domain name** | Needed for `NEXT_PUBLIC_SITE_URL` and the Supabase redirect list. |
| **Government link** | If a municipality or department ever commissions this, the independence wording (footer, banner, guidelines, privacy) must be reviewed. Until then it stays. |

## 2. The production Supabase project

The existing project is labelled "production" but holds invented seed data. The
clean route is a fresh project:

1. **You:** create a project in the chosen region (dashboard, New project). Save
   the database password in a password manager. Never paste it into chat.
2. Link and create the tables (this applies every file in `supabase/migrations/`
   in order):

        npx supabase link --project-ref <new-project-ref>
        npm run db:push

   Check that it targets the new project. `db:push` asks before changing anything.
3. **Do not run `db:seed`** on it. That script is for development only.
4. Run the advisor and read the result. The expected findings are listed in
   `docs/DATABASE.md` ("Security advisor findings we accepted"):

        npx supabase db advisors --remote --level warn

5. **You:** in the dashboard, Authentication:
   - Email confirmation: **on**.
   - Minimum password length: **8** or more.
   - Leaked password protection: **on** (may need a paid plan).
   - SMTP: set your own sender. The built-in one only reaches your project team.
   - URL Configuration: set the Site URL to your domain and add
     `https://your-domain/auth/confirm` to the redirect list.
6. **You:** note the project URL, the publishable key and the secret key (Settings, API keys).

If you keep the old project instead, you must delete the invented reports and
the `@civicpulse.test` accounts first. Ask for help with that so nothing real is lost.

## 3. Vercel

1. **You:** import the GitHub repository as a new Vercel project (framework: Next.js).
2. Node version: CI uses Node 26. Pick the newest Node version Vercel offers that
   is at least what you run locally.
3. Function region: set it to Cape Town (`cpt1`) if you chose a Cape Town database.
4. Environment variables (Project Settings, Environment Variables). Use the names
   in `.env.example`:

   | Name | Value | Secret? |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the project URL | no |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the publishable key | no |
   | `SUPABASE_SECRET_KEY` | the secret key | **yes, server only** |
   | `NEXT_PUBLIC_SITE_URL` | `https://your-domain` | no |
   | `SHOW_TEST_DATA_BANNER` | `false` once there is real data; otherwise leave unset | no |

   Never set `DEV_SEED_PASSWORD` on Vercel. Never give the secret key a
   `NEXT_PUBLIC_` prefix: that would send it to every visitor's browser.
   Use the Production scope for the real keys. Preview deployments should point at
   a separate test project, not at production data.
5. Deploy. The build runs `next build`; the same command passes in CI.
6. Add your domain under Domains and wait for HTTPS to turn on. The app sends
   HSTS in production, so HTTPS must work before real users arrive.

Upload size: Vercel functions accept request bodies up to about 4.5 MB. The report
form sends up to 3 photos, each about 0.5 MB after the browser shrinks it, so
this is fine. Do not raise the photo limits without re-checking.

## 4. First administrator

1. Register normally on the live site (confirm the email).
2. **You:** open `scripts/make-admin.sql`, replace the email with yours, and run
   it in the Supabase SQL editor. It should report one row.
3. Log in. A "Moderation" link appears. From `/staff/users` you can make others
   moderators. Role changes are written to the audit log.

## 5. Check the live site

After the first deploy, go through this by hand with a real account:

- [ ] Home, `/reports`, `/map`, `/guidelines`, `/privacy` load.
- [ ] Register, confirm the email, log in, log out.
- [ ] Password reset: the email arrives and the link works (never tested end to end).
- [ ] Submit a report with a map pin and a photo. The thank-you banner appears.
- [ ] The photo stays hidden until you approve it at `/staff/photos`, then shows.
- [ ] A second account can confirm ("I see this too") but not on its own report.
- [ ] `/staff` shows "Page not found" to an ordinary resident.
- [ ] `/api/health` returns `{"status":"ok"}`; `/robots.txt` and `/sitemap.xml` load.
- [ ] The orange test banner is gone (only after real data is in).
- [ ] View source or the network tab: no `SUPABASE_SECRET_KEY` anywhere.

## 6. After launch

- **Uptime:** point a free monitor (UptimeRobot, Better Stack) at `/api/health`.
- **Logs:** Vercel's Logs tab shows server errors. Supabase's Logs show database errors.
- **Backups:** Supabase's free plan has no automatic backups, and photo files are
  not part of database backups. Decide on a paid plan or scheduled exports before
  holding real reports.
- **Updates:** CI runs `npm audit` on every push. Update dependencies regularly,
  run `npm run check` and `npm run test:e2e`, then deploy.
- **Rolling back:** in Vercel, promote an earlier deployment. Database migrations
  only go forward: fix a bad one by adding a new migration, never by editing an
  applied one.
- **Database changes:** `npm run db:push` against the production project is a
  deliberate act. Read the migration first.

## 7. Known limits to decide on

- No self-service account deletion yet (POPIA). Someone must do it by request.
- Photo files are not deleted automatically when a report row is deleted.
- Public map pins are exact. Reporters are warned not to pin their home.
- The staff user list shows display names, not email addresses.
- HEIC photos straight from some phones may fail to upload in Chrome.
- The staff pages have not been tested on small phone screens.
- The independence disclaimer is deliberate: nothing here is official.

## 8. Launch checklist

| Item | Who | Done |
|---|---|---|
| Region chosen (Cape Town recommended) | You | |
| New Supabase project, migrations pushed, no seed data | You + Claude | |
| Email confirmation on, password length 8+, leaked-password protection, own SMTP | You | |
| Site URL and redirect URL added in Supabase | You | |
| Vercel project, environment variables, domain, HTTPS | You | |
| First administrator created | You | |
| Privacy notice completed and reviewed | You | |
| Moderators chosen | You | |
| Live-site checklist (section 5) passed | You | |
| Test banner switched off | You | |
| Uptime monitor and backup plan | You | |
