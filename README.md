# FormBox

**Create. Share. Collect. Understand.** A full-stack form-building SaaS built with Next.js App Router, TypeScript, React, Tailwind CSS v4, PostgreSQL, Drizzle ORM, Zod, Recharts, and Lucide React.

## What works

- Email/password registration and login with bcrypt-hashed passwords, signed HttpOnly seven-day sessions, logout, protected dashboard routes, and server-side ownership checks.
- Form creation, editing, duplication, deletion, searching, filtering, sorting, grid/list views, archiving, publishing, and unpublishing.
- Visual form builder with 12 question types, in-place question configuration, required fields, descriptions, options, rating/scale settings, question duplication/deletion/reordering (drag and drop plus keyboard-friendly up/down buttons), autosave, and save indicator.
- Form settings: submit text, confirmation message, collect email, multiple submissions, close form, response limit.
- Owner-only preview and public share links. Public forms validate answers on both client and server and persist responses to PostgreSQL.
- Response management with search, sorting, pagination, detailed answers, and CSV export. Answer snapshots preserve the original question label/type when a question changes or is deleted.
- Actual-data analytics: submission trends, choice distributions, rating averages, and overall form performance.
- Eight editable templates, dark mode, responsive navigation, loading states, toast feedback, empty states, and confirmation dialogs.

## Local development (zero external services)

Requirements: Node.js 20+, npm.

```bash
npm install
cp .env.example .env.local
# Set AUTH_SECRET in .env.local (generate with: openssl rand -hex 32)
npm run db:migrate
npm run dev
```

Open http://localhost:3000. Without `DATABASE_URL`, FormBox runs an **embedded PostgreSQL database** via PGlite stored at `./data/pglite`. This is real PostgreSQL, not a fake in-memory API. It persists between restarts. PGlite is intended for single-process development only: **stop the web server before running `db:migrate`**. Do not deploy the PGlite fallback on serverless hosting.

## Neon / production deployment

1. Create a Neon PostgreSQL database and copy its **pooled** connection string (with `sslmode=require`).
2. Set `DATABASE_URL`, optionally `DATABASE_URL_POOLED` for app traffic, `AUTH_SECRET` (at least 32 random bytes), and `NEXT_PUBLIC_APP_URL` in your Vercel project/environment. Do not expose `DATABASE_URL` or `AUTH_SECRET` to the browser.
3. Apply migrations from your local machine/CI with `DATABASE_URL="..." npm run db:migrate`. Run migrations **before** deploying new app code. The migration command loads `.env.local` automatically when available and uses the direct `DATABASE_URL`. The SQL files are in `drizzle/`.
4. Deploy the repository to Vercel (Next.js preset, `npm run build`). PostgreSQL TCP through `postgres-js` supports interactive transactions needed for response limits and form saves. Use the Neon pooled endpoint.
5. Use a single stable `AUTH_SECRET` across all deployment instances. Rotating it invalidates all existing sessions.

GitHub → Vercel: import the repository, set the environment variables above, and deploy. No paid service is required within Neon/Vercel free-tier limits. For local development with hosted Neon, set `DATABASE_URL` in `.env.local`; the migration command loads `.env.local` automatically.

### Environment variables

| Variable | Required in production | Description |
|---|---|---|
| `DATABASE_URL` | Yes | Neon direct PostgreSQL connection string for migrations; used for runtime if pooled URL is absent. Omit for local PGlite. |
| `DATABASE_URL_POOLED` | Recommended | Neon pooled PostgreSQL connection string for app runtime. |
| `AUTH_SECRET` | Yes | Long random secret for JWT signing. |
| `NEXT_PUBLIC_APP_URL` | Recommended | Base URL for deployment; used for reference and future integrations. |
| `PORT` | No | Server port, default 3000. |

See `.env.example` for a copyable template.

## Commands

```bash
npm run dev           # development server (0.0.0.0:3000 by default with -- --hostname 0.0.0.0)
npm run build         # production build + type validation
npm run start         # production server (run after build)
npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm run test          # Vitest unit tests
npm run test:smoke    # 22 full-stack checks against a running server
npm run db:migrate    # apply drizzle/*.sql migrations (stop PGlite server first)
npm run db:generate   # generate a Drizzle migration after schema changes
```

**Smoke test:** run the server in another terminal first. `SMOKE_URL` defaults to `http://localhost:3000`. The test creates randomized users/forms and removes the created forms. It checks authentication, unauthorized access, form CRUD, builder saves, publishing, validation, submissions, limits, response access, analytics, duplication, unpublishing, deletion, and logout.

## Architecture

- `src/app` — App Router pages, API route handlers, and protected dashboard routes.
- `src/components` — reusable UI, marketing chrome, builder, renderer, dashboard, analytics, responses.
- `src/db/schema.ts` — normalized users/forms/questions/responses/answers schema; cascade deletes, indexes, snapshots.
- `src/db/client.ts` — PostgreSQL connection (Neon/standard PostgreSQL) or embedded PGlite local fallback.
- `src/lib` — auth, validation, templates, answer rules, shared helpers.
- `drizzle/` — SQL migrations.
- `scripts/smoke.mjs` — full-stack integration checks.

## Security notes & operational limits

- Every private API handler verifies the signed session and form ownership on the server. Client-provided IDs/answers are validated; SQL is parameterized by Drizzle. Public routes expose only published forms.
- Session cookies are HttpOnly, SameSite=Lax, and Secure on HTTPS production deployments. Mutating APIs check Origin where provided. A missing Origin is accepted for non-browser clients; use edge/WAF CSRF enforcement if your threat model requires it.
- Public submissions use DB-backed, per-form/IP-hash rate limiting (5 per minute), transaction-protected response limits, and an IP-hash-based one-response-per-visitor option. IP hashing is best-effort: shared IPs can collide, and proxy forwarded headers must be trustworthy. For serious abuse resistance at scale, add trusted edge rate limiting or CAPTCHA.
- FormBox does not send emails, host file uploads, provide billing, or offer password recovery in this release. No payment provider or fake subscription is present.
- Migration runner uses idempotent SQL files, not a migration history table. Each new migration must be re-runnable or guarded; for larger deployments, switch to a versioned migration runner with a migration journal.

## Changes relative to the original `munachi-me/formbox` repository

This branch keeps the original `public/formbox.jpg` brand mark (including the favicon) and adds the About, Contact, Privacy, and Terms pages that were present in the original site. It adds owner-authorized individual-response deletion with a confirmation dialog, preserving the original response-management workflow. The original contact page used a mailto action; this branch keeps it honest as an email link rather than claiming a support backend exists.

The original project used Supabase authentication/database, a smaller question-type set, and client-side hooks. This branch is a Next.js/Drizzle/PostgreSQL rewrite with server-side ownership checks, local PGlite support, response snapshots, response limits, analytics, and automated tests. It does **not** migrate existing Supabase accounts/forms/responses. The two systems have different schemas and credential formats; plan an explicit data migration before replacing an existing production deployment.

The privacy/terms pages are transparent release summaries, not legal advice. Review them with your legal counsel and replace the contact email if appropriate before public launch.

## Neon environment provided for this workspace

The local, Git-ignored `.env.local` contains the supplied Neon credentials. Runtime queries prefer `DATABASE_URL_POOLED`; migrations use direct `DATABASE_URL`. FormBox still uses its own bcrypt/JWT authentication because `NEON_AUTH_BASE_URL` was supplied as a placeholder, not a real service URL. Credentials for Storage, AI Gateway and Realtime are present in the local env file but **not called by the app**: there is no file-upload, AI, or live subscription feature in FormBox. `neon.ts` is a CLI service declaration; the example function has not been deployed because Neon CLI authentication is unavailable in this sandbox. Do not treat configured env vars as proof that a service is integrated or deployed.

The provided credentials appeared in a conversation. Rotate the database password, object storage keys, AI token, realtime secret and `AUTH_SECRET` before production deployment, and update your deployment's environment variables.

## Second implementation update — integrations and UI

- The environment is validated centrally in `src/lib/env.ts`; production requires `AUTH_SECRET` (32+ characters) and a database URL. Secrets never cross into client components. The original bcrypt/JWT auth is retained: the supplied `NEON_AUTH_BASE_URL` remains a placeholder, and switching providers without a user migration would create inconsistent identities.
- Neon Postgres uses `DATABASE_URL_POOLED` for Next.js application traffic and the direct `DATABASE_URL` for migrations. `0003_covers.sql` adds cover-image object key and MIME columns. Migration **has not been applied to the remote Neon branch** in the latest run: the supplied direct database credential returned password authentication failed. The local PGlite development database has all three migrations.
- Private S3-compatible cover images use server-side AWS SDK, size/MIME/signature checks, randomized object keys, owner-only mutations, public reads only on published forms, DB metadata, and best-effort object cleanup. The configured Storage credential returned `InvalidAccessKeyId` (403), so uploads cannot succeed until it is rotated/reissued.
- AI form generation and question wording/options/description suggestions call the documented Neon AI Gateway `/v1/chat/completions` endpoint from authenticated server routes, Zod-validate results and require explicit user review. The configured Gateway token returned HTTP 401. The builder disables the entry points when connectivity checks fail.
- Realtime requires a sealed-query backend plus the `@neon/realtime` client; the current Node 20 environment is below the Neon Realtime toolchain’s Node 22 requirement. A safe subscription bridge has not been added, so no live events are claimed. Neon Functions are not required for the synchronous Next.js routes; `hello.ts` is the CLI-generated, undeployed example and is not used by the app.
- In local development, authenticated developers can check `/api/integrations/status` for **configured vs operational** status; it returns 404 in production. Never show a configured-only service as operational.
- Management UI now has compact forms and responses tables, multi-select/bulk form actions, bulk response deletion, real dashboard KPIs and response trends, and a more restrained neutral design. The builder has an AI entry point and cover-image control.

**Operational limitation:** Replace/rotate the supplied database, AI Gateway, and Storage credentials in a secure secret store, re-run `npm run db:migrate` against Neon, then repeat the smoke suite. Do not commit credentials or paste replacements into chat. The app does not support file-upload questions yet; cover images are the only storage-backed user uploads.

## Administrator control center

Set `ADMIN_USERNAME` (3+ characters), `ADMIN_PASSWORD` (12+ characters), and `ADMIN_SESSION_SECRET` (32+ characters) as **server-only secrets** to enable `/admin/login`. They are independent from member registration and are never stored in the database. Leave any of them unset to disable admin login. Admin sessions use a separately signed, eight-hour, HttpOnly, SameSite=Strict cookie; HTTPS deployments use Secure. Failed admin logins are recorded with a keyed IP hash in PostgreSQL and limited to five per 15 minutes. Place the app behind a trusted reverse proxy/WAF; do not trust client-supplied forwarded IP headers at an untrusted edge.

The separate `/admin` layout and all `/api/admin/*` operations validate the admin session on the server. Members cannot use admin API operations. Admin pages cover overview, members and details, forms and details, responses and details, managed templates, tracked cover storage, activity, settings, and integration diagnostics. Account suspension invalidates member sessions and blocks login; reactivation restores access. Admin templates live in PostgreSQL and published ones appear alongside the built-in code-managed templates for members.

`0004_admin.sql` adds account suspension, tracked cover size, auditable events, distributed login attempt records, managed templates and platform settings. Run `npm run db:migrate` against the production **direct** `DATABASE_URL` before deploying the new code. Audits cover member registration and updates, form creation/publication/deletion, public responses, template changes, administrative moderation and settings changes. Logs omit passwords and tokens.

The admin settings with implemented effects are registration availability (blocks registration), maintenance mode (blocks public submissions), and maximum cover size (checked on upload). Storage shows database-tracked cover objects and, when S3 connectivity works, a bounded read-only orphan count. Admin cover deletion requires the storage service to be operational. The integration page uses safe read-only probes and never returns secrets.

### QA-only embedded database

For local QA when the supplied Neon password is invalid, `FORMBOX_LOCAL_TEST=1` explicitly permits PGlite with `next start` **only outside Vercel**. This is not a serverless production configuration and should never be set in a deployment. Normally a production start without `DATABASE_URL` fails closed. The QA preview intentionally does not set permanent admin credentials; configure them securely to use the admin interface.

Run `npm run test:admin` with a running server configured with matching `ADMIN_USERNAME` and `ADMIN_PASSWORD`. The suite covers admin login, member suspension/reactivation, global form moderation, template CRUD, response deletion, maintenance/registration controls, and member/admin authorization. It creates and removes a temporary member; it restores platform settings after the test.

### Current admin limitations

Admin form editing covers title, description and status, not the full question builder. Built-in templates are code-managed and not editable through admin; custom managed templates use a validated JSON question editor. Admin storage cannot remove untracked orphan objects yet and cannot view files while the supplied S3 credential is rejected. Registration/form/response trend comparisons beyond the response chart are not implemented. The supplied Neon database password still rejects authentication, so `0004_admin.sql` is applied to local PGlite only until valid Neon credentials are configured. Do not treat local smoke tests as proof of remote database readiness.

## Plans and usage (migration 0005)

Apply `drizzle/0005_plans.sql` to PostgreSQL before deploying the plans code. It creates persistent plan definitions and entitlements, inserts Free, Pro and Business defaults without overwriting later admin edits, and adds `users.plan_id NOT NULL DEFAULT 'free'` with a foreign key. Existing accounts receive Free without deleting or rewriting forms or responses. Pro/Business are subscription-ready definitions **but are not self-service subscriptions**; only a separately authenticated administrator can assign them. No payment provider or checkout exists.

The Free defaults are 3 forms, 2 concurrently published forms, 15 questions per form, 100 new retained responses in each UTC calendar month, 500 total retained responses, 25 MB tracked cover storage and 10 proposed monthly AI requests. The existing question types do not include file-upload questions; file-question and file-size entitlements are schema-ready but file uploads by respondents are not implemented. The cover-image pipeline retains its existing stricter 4 MB per-cover validation. Plan definitions can be edited from `/admin/plans`; changes are audited. Account reassignment from `/admin/members/[memberId]` is audited with previous and new plan. Member plan fields are never accepted by public registration or profile mutations.

Usage is aggregated from actual forms, retained responses and tracked cover-image sizes rather than mutable counters. The UTC month boundary is used consistently; deleting a response removes it from both retained and current-month aggregates when applicable. Account row locks serialize form creation/duplication, publishing, question saves and public submissions across an account in PostgreSQL transactions. Limits are checked after validation and before writing responses. Public forms show a friendly unavailable message when the owner has hit a response limit. `GET /api/usage` returns the signed-in member's plan and current usage; dashboard, settings, forms and responses surfaces display it. `npm run test:plans` runs quota, concurrency, assignment and reconciliation integration checks against an already running QA server with matching `ADMIN_USERNAME` and `ADMIN_PASSWORD`.

**Known gaps:** There is no respondent file-upload question type, so its planned quota cannot be exercised. AI usage is not yet metered or rate-limited by the proposed plan entitlement; external Gateway availability still depends on valid credentials. The storage quota counts tracked cover files only; external orphan objects cannot be included until storage credentials work. Old accounts whose historical usage exceeds Free limits retain all data and may edit existing content without expanding capacity, but new quota-consuming actions are blocked. There is no payment flow or automatic upgrade. Full browser-based responsive/theme QA was not performed by the HTTP smoke suite; test it before production release. Neon migration 0005 was only applied to local PGlite because the supplied Neon password still fails authentication.

### Deployment database readiness (required before releasing this branch)

If production logs say `relation "platform_settings" does not exist`, the running application is connected to a database without migration `0004_admin.sql`. Plans additionally require `0005_plans.sql`. **Do not create just that table by hand, ignore the exception, or enable PGlite on Vercel.** Obtain a valid **direct** Neon PostgreSQL connection string for the **same database/branch** used by the application, set it as server-only `DATABASE_URL`, and ensure the deployed `DATABASE_URL_POOLED` points to that same database/branch. Then run:

```sh
npm ci
npm run db:migrate
npm run db:check
```

Run these commands in a secure CI/deployment environment **before** promoting the new application build. `db:migrate` now refuses pooled-only or production-without-direct migrations rather than silently running against a local database. Hosted migrations take a PostgreSQL advisory lock, apply each file in a transaction, and verify required tables/columns afterwards; idempotent migration scripts preserve existing records. `db:check` checks both direct and pooled endpoints when present. `GET /api/health/ready` checks the **runtime** database and returns `200 {"status":"ready"}` or `503` without connection details. Make this check a deployment health gate. A schema mismatch in an API returns a temporary `503` rather than an internal SQL error to the user; this does **not** replace applying migrations.

The supplied database credentials currently return PostgreSQL `28P01` (authentication failure) on **both** direct and pooled connections. Until the operator replaces them in the deployment secret store and runs the migrations, neither this code nor a successful build can repair the production database. Do not paste credentials into issues/chat or commit them. If the deployment uses a different Neon branch, verify both URLs and run migrations there as well.
