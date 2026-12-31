# Launchdesk — Production Security Audit & Hardening Report

**Audit Date:** 2026-12-30  
**Scope:** Full-stack security audit and hardening of Launchdesk (`client/` React + Vite SPA, `server/` Express API, Neon PostgreSQL + Object Storage) while preserving existing schema, stack, and functionality.

---

## 1. Executive Summary

Twelve application security domains and Neon PostgreSQL configuration controls were inspected against the repository and live Neon `production` project (`dawn-lab-11796385`). High-severity issues—including hardcoded admin credentials shipped in the frontend JavaScript bundle, a static JWT fallback secret, permissive SVG uploads, missing rate limiting and security headers, `rejectUnauthorized: false` TLS validation on Neon, and public disclosure of admin `verified_by` emails—were remediated and verified with automated security and E2E tests.

---

## 2. Findings & Applied Fixes (12 Security Areas)

| # | Area | Finding Before Audit | Status & Fix Implemented |
| :--- | :--- | :--- | :--- |
| 1 | **Exposed Credentials & Tokens** | `AdminLoginPage.jsx` shipped plaintext default passwords, a one-click `Fill` button, and a default email in the client JS bundle; `AdminLayout.jsx` fell back to a default email; `README.md` (committed in `79b73a9` / `743248f`) listed default passwords. `.env`, `.env.local`, and `server/.env` were never tracked in Git. | **Fixed:** Removed all hardcoded passwords, prefilled login email, and `Fill` helper from `AdminLoginPage.jsx`, removed the email fallback in `AdminLayout.jsx`, and scrubbed plaintext credentials from `README.md`. **Action required:** Rotate the previously committed default passwords in Neon before launch. |
| 2 | **Env Management & `.gitignore`** | `.gitignore` excluded `.env`, `.env.local`, and `server/.env`, but lacked `client/.env` / `client/.env.local`; no `.env.example` templates existed. | **Fixed:** Added `client/.env` and `client/.env.local` to `.gitignore` and created placeholder-only [server/.env.example](server/.env.example) and [client/.env.example](client/.env.example). |
| 3 | **Authentication & Password Hashing** | `POST /api/users` accepted weak passwords without email validation and hashed at cost `10`. `db/init.js` used hardcoded literals (`bcrypt` cost `10`). | **Fixed:** Enforced valid email format and minimum 8-character passwords on `POST /api/users` with `bcrypt` cost `12`; updated `db/init.js` to use `ADMIN_INIT_PASSWORD` / `EDITOR_INIT_PASSWORD` env vars (`bcrypt` cost `12`) when bootstrapping an empty `admins` table. |
| 4 | **Backend Admin Authorization (RBAC)** | `GET /api/users` allowed `Editor` accounts to enumerate all admin emails; `DELETE /companies/:id` and `DELETE /jobs/:id` lacked positive-integer ID checks before querying. | **Fixed:** Restricted `GET /api/users` with `requireOwner` (matching `POST`/`DELETE /api/users`); gated the Settings users panel in `AdminSettingsPage.jsx` to `Owner`; added `Number.isInteger(id) && id > 0` checks on delete/update routes. |
| 5 | **Private User Information Access** | Public `GET /api/jobs` and `GET /api/jobs/:id` returned `SELECT j.*`, exposing `verified_by` (admin login email) to anonymous users. `POST /api/alerts` echoed full `saved_searches` row including email. | **Fixed:** Stripped `verified_by` from unauthenticated `GET /api/jobs` and `GET /api/jobs/:id` responses; restricted `POST /api/alerts` `RETURNING` columns to `id, query, filters, created_at`. `job_reports` and `admins` remain protected behind `requireAuth` / `requireOwner`. |
| 6 | **SQL Injection** | Queries across `jobs.js`, `companies.js`, `analytics.js`, `reports.js`, `settings.js`, `auth.js`, and `rss.js`/`seo.js` use parameterized `$1, $2...` placeholders; `company_id` query param cast via `Number()` without validation. | **Verified & Hardened:** Confirmed 100% parameterized SQL across all routes and added strict positive-integer validation on `company_id` and `:id` params (verified against `' OR 1=1 --` and `;DROP TABLE` probes). |
| 7 | **XSS & Unsafe Rendering / Uploads** | `upload.js` permitted `image/svg+xml` (`file.mimetype.startsWith('image/')`) without verifying file signatures, risking stored XSS in public object storage; `CompaniesPage.jsx` accepted arbitrary `http`-prefixed URLs. | **Fixed:** Restricted `/api/upload` strictly to raster MIME types (`png`, `jpeg`, `webp`, `gif`) verified by binary magic bytes; validated proxy read keys (`SAFE_OBJECT_KEY_RE`) with `X-Content-Type-Options: nosniff`; validated `company.website` URLs in `CompaniesPage.jsx` and `companies.js`. Verified `RichText.jsx` uses React JSX nodes (no `dangerouslySetInnerHTML`) with `http(s):`/`mailto:` allowlisting. |
| 8 | **Input Validation** | `companies.js` and `settings.js` lacked URL/length bounds; `alerts` accepted arbitrary JSON sizes. | **Fixed:** Added safe URL validation (`http:`/`https:`/`mailto:` where applicable) and field length bounds across `companies.js`, `settings.js`, `jobs.js`, and `reports.js`. |
| 9 | **CORS Configuration** | `server.js` permitted `*` in `allowedOrigins` and always matched `http://localhost:*` even in production. | **Fixed:** Removed `*` wildcard bypass, gated local `localhost`/`127.0.0.1` dev origins strictly to `NODE_ENV !== 'production'`, and restricted CORS `methods` and `allowedHeaders`. |
| 10 | **Rate Limiting & Security Headers** | No rate limiting or HTTP security headers (`nosniff`, `X-Frame-Options`, `Referrer-Policy`, `HSTS`) existed. | **Fixed:** Added `server/middleware/security.js` (`securityHeaders`, `createRateLimiter`), disabled `X-Powered-By`, enabled `trust proxy = 1`, and applied rate limits on `/api/auth/login` (`15 / 15m`), `POST /api/reports` & `POST /api/alerts` (`30 / 15m`), `/api/jobs/:id/click` (`120 / 1m`), and `/api/*` (`600 / 5m`). |
| 11 | **JWT Security** | `middleware/auth.js` fell back to a hardcoded string (`launchdesk-dev-secret-change-in-production`), allowed `30d` tokens without algorithm pinning, and did not verify live user existence/role in DB. | **Fixed:** Production fails closed if `JWT_SECRET` is missing or `< 32` chars; local dev without env uses an ephemeral CSPRNG secret; pinned `HS256`; tightened expiry to `7d` (`rememberMe`) / `12h`; `requireAuth` now verifies active `admins` row and authoritative DB role. |
| 12 | **Error Hygiene** | `server.js` global error handler and `/api/health` / `upload.js` leaked raw `err.message` strings in `500` responses. | **Fixed:** Sanitized `500` and `/api/health` error responses to return generic messages while logging details server-side, plus added `SIGTERM`/`SIGINT` graceful shutdown. |

---

## 3. Neon PostgreSQL Security & Operations Review

Verified against project `dawn-lab-11796385` (`region: aws-ap-southeast-1`, `Postgres 18`, `branch: production`, `subscription_type: free_v3`):

1. **Credential Isolation:** `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, and S3 credentials reside exclusively in `server/.env` (backend) and `.env.local` (Neon CLI root), both ignored by `.gitignore` and never referenced in `client/`.
2. **Encrypted Connections (TLS):** Replaced `ssl: { rejectUnauthorized: false }` in `server/db/pool.js` with `ssl: { rejectUnauthorized: true }` for Neon/remote connections. Note: `DATABASE_URL` connects via Neon's PgBouncer pooler (`-pooler`) with `sslmode=require&channel_binding=require`.
3. **Pooling & Timeouts:** Runtime `Pool` configured with `max: 10`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 10000`, `statement_timeout: 15000`, and `query_timeout: 15000`, plus `pool.on('error')` logging and graceful `pool.end()` on shutdown.
4. **Constraints & Indexes:** Inspected all 7 tables (`admins`, `companies`, `jobs`, `job_analytics_events`, `site_settings`, `saved_searches`, `job_reports`)—verified primary keys, foreign keys (`jobs.company_id`, `job_analytics_events.job_id`, `job_reports.job_id`), `UNIQUE` constraints (`admins.email`, `companies.name`), `CHECK` constraints (status/work mode/job type/experience/role/report status), and 18 `pg_indexes`.
5. **Database Role Permissions:** Current runtime role `neondb_owner` has `rolsuper: false` (not superuser), `rolcreaterole: true`, `rolcreatedb: true`, `rolbypassrls: true`.
6. **Safe Database Migration Procedure:**
   - Updated `server/db/init.js` to connect via `DATABASE_URL_UNPOOLED || DATABASE_URL` (direct unpooled endpoint, recommended by Neon for DDL migrations).
   - Before applying any schema or destructive change to `production`, create an isolated copy-on-write Neon branch:
     ```bash
     neon branches create --project-id dawn-lab-11796385 --name migration-test
     # Run and verify migrations against the test branch connection string, then delete when done:
     neon branches delete --project-id dawn-lab-11796385 migration-test
     ```
   - Use additive/idempotent SQL (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) rather than destructive drops.
7. **Backup & Restore Options on Current Neon Plan (`free_v3`):**
   - Verified `history_retention_seconds: 21600` (**6 hours** of instant Point-in-Time Restore via Neon branching/restore) and `branches_limit: 10` (currently 1 branch used; `protected: false`).
   - Because Free plan instant history is limited to 6 hours, schedule external logical backups (`pg_dump "$DATABASE_URL_UNPOOLED"`) before major releases or upgrade to a paid Neon plan for 7–30 day PITR retention and protected branches.

---

## 4. Modified & Created Files

- **Created:** `server/middleware/security.js`, `server/test/security-checks.js`, `server/.env.example`, `client/.env.example`, `SECURITY_REPORT.md`
- **Modified:** `.gitignore`, `README.md`, `server/db/pool.js`, `server/db/init.js`, `server/middleware/auth.js`, `server/routes/auth.js`, `server/routes/upload.js`, `server/routes/companies.js`, `server/routes/settings.js`, `server/routes/jobs.js`, `server/server.js`, `server/test/e2e.js`, `client/src/pages/admin/AdminLoginPage.jsx`, `client/src/components/AdminLayout.jsx`, `client/src/pages/admin/AdminSettingsPage.jsx`, `client/src/pages/CompaniesPage.jsx`

---

## 5. Verification & Test Results

- **`npm run build --prefix client`:** Exited `0` (`3.63s`, 1678 modules).
- **`node server/db/init.js`:** Exited `0` — verified direct unpooled connection with `rejectUnauthorized: true` against Neon `neondb`.
- **`node server/test/security-checks.js`:** Exited `0` — verified production `JWT_SECRET` `< 32` char fail-closed startup guard, HTTP `429` + `Retry-After` rate limiting, and zero hardcoded passwords/secrets across all 26 built JS bundle chunks in `client/dist/assets/`.
- **`node server/test/run-e2e.js`:** Exited `0` — passed all 10 integration & security suites (headers, disabled `X-Powered-By`, `verified_by` stripped from public responses, `401` on invalid/missing JWT, `403` Owner RBAC blocking `Editor` on `/api/users`, `400` blocking SVG XSS & spoofed magic-byte uploads, parameterized SQLi check, plus full CRUD/analytics/RSS/sitemap/reports flows).

---

## 6. Remaining Risks & Pre-Launch Action Items

1. **Rotate Previously Seeded Admin Passwords (Critical):** Because default passwords were previously present in Git commit history (`79b73a9` / `743248f`), rotate both `Owner` and `Editor` credentials in Neon `production` (create new Owner in **Admin Settings → Admin users & roles** and remove the old accounts, or update hashes directly) before deploying publicly.
2. **Client-Side JWT Storage (`localStorage` / `sessionStorage`):** Tokens stored in Web Storage remain readable to any JS executed in the same origin. Ensure third-party scripts (including future AdSense tags) are strictly vetted; migrating admin auth to `HttpOnly; Secure; SameSite=Lax` cookies would further harden against XSS token theft if cross-origin Render/Vercel cookie attributes are configured later.
3. **In-Memory Rate Limiting Scope:** `server/middleware/security.js` stores counters per Node process (effective on a single Render instance, resets on restart). Add an external store (e.g., Upstash Redis) if scaling horizontally across multiple backend instances.
4. **Upstream Package Audit & `multer` `1.x`:** `server/package.json` uses `multer@1.4.5-lts.1` (1.x branch has historical DoS advisories on malformed multipart requests). Upgrade to `multer@2.x` in a planned dependency update when ready.
5. **Neon Free Plan Operational Limits:** Only 6 hours of built-in PITR retention exists under `free_v3`, and `production` branch currently has `protected: false`. Set up external `pg_dump` backups via `DATABASE_URL_UNPOOLED` and configure `JWT_SECRET`, strict `FRONTEND_URL` / `PUBLIC_SITE_URL`, and `NODE_ENV=production` in Render before launch.
