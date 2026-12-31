# Launchdesk — Full-Stack Technical, UX, SEO, Security & AdSense Audit

**Project:** Launchdesk (`Every opening, one desk. Find it, track it, land it.`)  
**Target Audience:** Freshers, graduates, interns, and experienced job seekers in India  
**Target Production Stack:** Render (Node.js/Express API) + Frontend Hosting (Vercel / static CDN) + Custom `.in` Domain + Neon (PostgreSQL & Object Storage) + Google AdSense  
**Audit Date:** 2026-12-30  
**Scope:** Read-only repository inspection (no application code modified during this audit)

---

## Executive Summary & Overall Readiness

Launchdesk currently has a **solid MVP foundation** with a clean React + Vite + Tailwind frontend, an Express + PostgreSQL REST API, Neon Object Storage media uploads, and an Admin Console. However, before launching on a custom `.in` domain and applying for **Google AdSense**, there are **critical security, SEO, legal, and content-depth blockers** that must be resolved:

- **Critical Security Blockers:** Hardcoded demo Admin/Editor credentials and a one-click `Fill` button are shipped in the production frontend bundle (`client/src/pages/admin/AdminLoginPage.jsx`), `JWT_SECRET` has an insecure hardcoded fallback (`server/middleware/auth.js`), `multer` is on deprecated `1.x` with known vulnerabilities, SVG uploads could pose stored XSS risks, and rate limiting / security headers (`helmet`) are absent.
- **Google AdSense & Legal Blockers:** Privacy and About are hidden inside modal dialogs (`PublicLayout.jsx`) rather than crawlable standalone pages; there are no Terms of Service, Disclaimer, Contact page, AdSense/cookie disclosures, or India DPDP Act notices; pure Client-Side Rendering (CSR) serves an empty `<div id="root"></div>` to bots; and listing content is too thin for AdSense approval without original career/fresher resources.
- **SEO & `.in` Growth Blockers:** Missing `schema.org/JobPosting` JSON-LD (Google for Jobs), missing `sitemap.xml`, missing `robots.txt`, missing Open Graph / WhatsApp link preview tags, numeric-only job URLs (`/jobs/:id`), and a hardcoded relative `/jobs.rss` link in `AlertModal.jsx` that will break on separate frontend/backend origins.

---

## Verification Scope: Tested vs. Untested

| Area | Status | What Was Actually Observed |
| :--- | :--- | :--- |
| **Frontend Production Build** | **Verified** | `npm run build --prefix client` succeeded (`✓ built in 3.52s`), producing code-split chunks in `client/dist/`. |
| **Database Schema & Seed** | **Verified** | `node server/db/init.js` initialized Neon PostgreSQL (`admins`, `companies`, `jobs`, `job_analytics_events`, `site_settings`, `saved_searches`). |
| **Backend API & Storage E2E** | **Verified** | `node server/test/run-e2e.js` verified `/api/health`, `/api/auth/login`, `/api/auth/me`, `/api/jobs` filters, `/api/upload` to Neon Object Storage + HTTP 200 read, job CRUD, view/click counters, `/api/analytics`, `/jobs.rss`, `/api/companies`, `/api/jobs/export/csv`, and `/api/alerts`. |
| **Brand Logo & Favicon Assets** | **Verified** | `brand/launchdesk-logo.jpg`, `brand/launchdesk-whatsapp-logo.jpg`, and `client/public/apple-touch-icon.png` visually inspected. |
| **Browser UI / Mobile Viewport** | **Untested** | No Playwright/Cypress/manual headless browser pass has tested responsive layouts, mobile job-card click behavior, modal focus/keyboard traps, CSV browser download, or rich-text toolbar UX. |
| **Accessibility (`a11y`) & Core Web Vitals** | **Untested** | No `axe-core` audit, keyboard-only walkthrough, or Lighthouse LCP/INP/CLS measurement has been run. |
| **Dependency Vulnerability Scan** | **Untested** | `npm audit` returned `403 Forbidden` due to sandbox/registry policy during this audit; `npm install` previously logged a deprecation/vulnerability warning for `multer@1.4.5-lts.2`. |
| **Email Alerts, Render/Vercel Live, AdSense** | **Untested** | No email delivery provider exists; live Render, frontend hosting, custom `.in` DNS/TLS, and AdSense verification are not yet deployed. |

---

## Master Classification Matrix

| # | Audit Domain | Classification | Severity | Primary Affected Files |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Frontend & Backend Architecture | **Already implemented** / **Requires improvement** | Medium | `client/src/`, `server/` |
| 2 | Technology Stack & Dependencies | **Already implemented** / **Requires improvement** | High | `server/package.json`, `client/package.json` |
| 3 | Folder Structure | **Already implemented** | Low | Root, `client/`, `server/`, `brand/` |
| 4 | Database Schema & Relationships | **Already implemented** / **Requires improvement** | Medium | `server/db/init.js`, `server/db/pool.js` |
| 5 | Authentication & Authorization | **Partially implemented** / **Requires improvement** | **Critical** | `client/src/pages/admin/AdminLoginPage.jsx`, `server/middleware/auth.js`, `server/routes/auth.js` |
| 6 | User & Admin Functionality | **Partially implemented** | Medium | `client/src/components/JobFormView.jsx`, `client/src/pages/JobDetailPage.jsx`, `server/routes/settings.js` |
| 7 | Job Posting & Application Workflows | **Partially implemented** / **Requires improvement** | High | `server/routes/jobs.js`, `client/src/pages/JobDetailPage.jsx` |
| 8 | Existing Pages & Navigation | **Partially implemented** | High | `client/src/App.jsx`, `client/src/components/PublicLayout.jsx` |
| 9 | Mobile Responsiveness | **Partially implemented** / **Requires improvement** | Medium | `client/src/pages/HomePage.jsx`, `client/src/pages/admin/AdminJobsPage.jsx` |
| 10 | SEO Implementation | **Missing** / **Requires improvement** | **Critical** | `client/index.html`, `client/src/pages/*`, `server/routes/rss.js` |
| 11 | Website Performance | **Already implemented** / **Requires improvement** | Medium | `client/vite.config.js`, `client/src/lib/api.js`, `server/server.js`, `client/src/components/SavedJobsDrawer.jsx` |
| 12 | Security Vulnerabilities | **Requires improvement** | **Critical** | `AdminLoginPage.jsx`, `server/server.js`, `server/middleware/auth.js`, `server/routes/upload.js` |
| 13 | Privacy & Legal Pages | **Partially implemented** / **Missing** | **Critical** | `client/src/components/PublicLayout.jsx`, `client/src/App.jsx` |
| 14 | Google AdSense Readiness | **Missing** | **Critical** | `client/public/`, `client/index.html`, `client/src/pages/` |
| 15 | Production Deployment Configuration | **Partially implemented** | High | `client/vercel.json`, `server/server.js`, `client/src/components/AlertModal.jsx` |

---

## Detailed Findings by Audit Area

### 1. Frontend & Backend Architecture
- **Classification:** **Already implemented** (core split SPA + REST API) / **Requires improvement** (validation, error boundaries, SSR/pre-rendering)
- **Current State:**
  - `client/` is a React 18 + Vite 6 SPA using `react-router-dom` v6, Tailwind CSS v4, Axios (`client/src/lib/api.js`), and React Context (`AuthContext`, `SavedJobsContext`, `SettingsContext`).
  - `server/` is an Express 4 REST API connected to Neon PostgreSQL (`pg` pool) and Neon Object Storage (`@aws-sdk/client-s3`).
- **Gaps & Severity:**
  - **Medium:** No React Error Boundary around routes (`client/src/App.jsx`) — runtime exceptions render a blank page.
  - **Medium:** No centralized schema validation middleware (e.g., `zod`) on Express request bodies/query parameters (`server/routes/*.js`).
  - **High (SEO/AdSense impact):** Pure client-side rendering (CSR) means social bots (WhatsApp, LinkedIn) and non-JS crawlers receive an empty `<div id="root"></div>`.
- **Recommended Solution:** Add a top-level React `ErrorBoundary`, introduce `zod` request validation middleware in `server/middleware/validate.js`, and add either server-side HTML meta injection / dynamic prerendering (or migrate public SEO pages to SSR/SSG or a lightweight Express/Edge meta-tag & prerender layer).

### 2. Technology Stack & Dependencies
- **Classification:** **Already implemented** / **Requires improvement**
- **Affected Files:** `client/package.json`, `server/package.json`
- **Current State:**
  - Frontend: `react@^18.3.1`, `react-dom@^18.3.1`, `react-router-dom@^6.28.0`, `axios@^1.7.9`, `lucide-react@^0.468.0`, `tailwindcss@^4.0.0`, `vite@^6.0.3`.
  - Backend: `express@^4.21.2`, `pg@^8.13.1`, `bcryptjs@^2.4.3`, `jsonwebtoken@^9.0.2`, `multer@^1.4.5-lts.1`, `@aws-sdk/client-s3@^3.700.0`, `@aws-sdk/s3-request-presigner@^3.700.0`, `cors@^2.8.5`, `dotenv@^16.4.7`.
- **Gaps & Severity:**
  - **High:** `multer@^1.4.5-lts.1` is deprecated and flagged by npm for known security vulnerabilities (upgrade to `multer@^2.x`).
  - **High:** Missing `helmet`, `express-rate-limit`, and `compression` in `server/package.json`.
  - **Low:** Unused dependency `@aws-sdk/s3-request-presigner` in `server/package.json` (code uses `public_read` direct URLs and `GetObjectCommand`).
  - **Low:** No linter/formatter (`eslint`, `prettier`) or browser test runner (`vitest`, `playwright`) configured.
- **Recommended Solution:** Upgrade `multer` to `2.x`, add `helmet`, `express-rate-limit`, `compression`, and `zod` to `server/`, remove unused packages, and add ESLint + Playwright CI checks.

### 3. Folder Structure
- **Classification:** **Already implemented**
- **Affected Paths:** `client/`, `server/`, `brand/`, `neon.ts`, `README.md`, `.gitignore`
- **Current State:** Clean separation between `client/src/{components,context,lib,pages,pages/admin}`, `client/public/`, and `server/{db,middleware,routes,test}/`.
- **Gaps & Severity:**
  - **Low:** `brand/` assets at root are not deployed with `client/` unless copied into `client/public/` (e.g., for OG default share image `og-default.jpg`).
- **Recommended Solution:** Copy/optimize a default Open Graph share image into `client/public/` alongside favicons.

### 4. Database Schema & Relationships
- **Classification:** **Already implemented** / **Requires improvement**
- **Affected Files:** `server/db/init.js`, `server/db/pool.js`
- **Current State:**
  - 6 PostgreSQL tables: `admins`, `companies`, `jobs`, `job_analytics_events`, `site_settings`, `saved_searches`.
  - Foreign keys: `jobs.company_id -> companies.id` (`ON DELETE CASCADE`), `job_analytics_events.job_id -> jobs.id` (`ON DELETE CASCADE`).
  - Indexes on `jobs(status, created_at DESC)`, `jobs(category)`, `jobs(work_mode)`, `jobs(job_type)`, `jobs(company_id)`, and `job_analytics_events(created_at DESC, event_type)`.
- **Gaps & Severity:**
  - **Medium:** `jobs` lacks `slug`, `salary_currency`, `education_details`, `batch_years` (useful for Indian freshers, e.g., `2025/2026`), `is_featured`, and `last_verified_at` fields.
  - **Medium:** `ON DELETE CASCADE` on `jobs.company_id` permanently deletes all job listings and analytics history if a company is deleted in `DELETE /api/companies/:id` (`server/routes/companies.js`).
  - **Medium:** No `guides` / `articles` table (or MDX/CMS source) for original editorial content needed for Indian fresher SEO and AdSense approval.
  - **Low:** `server/db/pool.js` sets `ssl: { rejectUnauthorized: false }` unconditionally when connecting to `neon.tech`; Node `pg` also warns on `sslmode=require` alias changes.
- **Recommended Solution:** Add `slug` (unique indexed) to `jobs` and `companies`; prevent deleting companies that still have jobs (or soft-archive); add `articles`/`guides` table if managing career guides via Admin; tighten TLS configuration using standard `sslmode=verify-full` where supported.

### 5. Authentication & Authorization
- **Classification:** **Partially implemented** / **Requires improvement**
- **Affected Files:** `client/src/pages/admin/AdminLoginPage.jsx`, `server/middleware/auth.js`, `server/routes/auth.js`, `client/src/lib/api.js`
- **Current State:**
  - `POST /api/auth/login` hashes/verifies passwords with `bcryptjs` and issues a 7d/30d JWT (`jsonwebtoken`).
  - `requireAuth` protects mutating admin routes; `requireOwner` restricts `POST /api/users` and `DELETE /api/users/:id`.
  - Public navbar `Admin sign in` button was removed (`PublicLayout.jsx`), leaving `/admin` URL-only.
- **Gaps & Severity:**
  - **Critical:** `client/src/pages/admin/AdminLoginPage.jsx` (lines 171–210) **hardcodes and displays the live Owner & Editor email/passwords in client-side JSX** (`admin@company.com` / `Admin@123`, `editor@company.com` / `Editor@123`) plus a one-click `Fill` button. Anyone inspecting `/admin/login` or the built JS bundle gets full Owner access.
  - **Critical:** `server/middleware/auth.js` line 3 falls back to `'launchdesk-dev-secret-change-in-production'` if `JWT_SECRET` is unset.
  - **High:** No brute-force rate limiting or account lockout on `POST /api/auth/login`.
  - **Medium:** `GET /api/users` (`server/routes/auth.js` line 73) uses `requireAuth` instead of `requireOwner`, allowing `Editor` accounts to enumerate all admin accounts.
  - **Medium:** `client/src/lib/api.js` stores JWTs in `localStorage`/`sessionStorage` (exposed to any XSS), and there is no password-change endpoint or real password-reset token flow.
- **Recommended Solution:** Immediately remove all hardcoded credentials and the demo `Fill` block from `AdminLoginPage.jsx`; fail fast on startup if `JWT_SECRET` is missing or weak in `NODE_ENV=production`; enforce `requireOwner` on `GET /api/users`; add `express-rate-limit` on auth endpoints; add a `PUT /api/auth/password` change-password flow; consider HttpOnly `SameSite=Lax/Strict` cookies.

### 6. User & Admin Functionality
- **Classification:** **Partially implemented**
- **Affected Files:** `client/src/components/JobFormView.jsx`, `client/src/pages/JobDetailPage.jsx`, `client/src/pages/HomePage.jsx`, `server/routes/settings.js`, `server/routes/analytics.js`
- **Current State:**
  - Job seekers can search, filter, sort, bookmark (`localStorage`), copy share links, view company directories, and submit alert emails.
  - Admins can manage jobs (create, edit, draft, publish, unpublish, bulk close, CSV export), companies, uploaded images, analytics, and site settings.
- **Gaps & Severity:**
  - **High:** **Rich-text mismatch:** `JobFormView.jsx` (lines 495–544) provides Bold, Italic, Bullet, Quote, and Link formatting buttons that insert Markdown, **but `JobDetailPage.jsx` (line 199) and `HomePage.jsx` (line 605) call `stripMarkdown()`**, discarding all formatting and links instead of rendering sanitized HTML/Markdown.
  - **High:** **Non-functional Alert & Expiry Emails:** `POST /api/alerts` stores rows in `saved_searches`, and `Settings` toggles `notify_on_expiry`, **but no email delivery worker or cron exists** to send job alerts or admin expiry reminders, and there is no admin subscriber view or unsubscribe route.
  - **Medium:** **No auto-expiry of past-deadline jobs:** Jobs whose `deadline` has passed remain `Live` on the public board and in `/jobs.rss` until manually closed.
  - **Medium:** **Limited India fresher/intern UX:** Missing quick-access Fresher / Internship / Off-Campus Drive / Remote / City hubs (`Bengaluru`, `Hyderabad`, `Pune`, `Delhi NCR`, `Mumbai`, `Chennai`), batch/eligibility tags, and verified badge indicators.
- **Recommended Solution:** Render sanitized Markdown safely (e.g., `marked` + `DOMPurify` or structured React renderer); integrate an email provider (Resend / Brevo / Nodemailer SMTP) with double opt-in & one-click unsubscribe for `saved_searches`; auto-filter or auto-close expired deadlines; add Indian fresher-focused filters and city/role hubs.

### 7. Job Posting & Application Workflows
- **Classification:** **Partially implemented** / **Requires improvement**
- **Affected Files:** `server/routes/jobs.js`, `client/src/pages/JobDetailPage.jsx`, `client/src/components/JobFormView.jsx`
- **Current State:** Full CRUD works via API (`POST/PUT/DELETE /api/jobs`), `apply_clicks` increments on `POST /api/jobs/:id/click`, and `views_count` increments on `GET /api/jobs/:id`.
- **Gaps & Severity:**
  - **High:** `apply_url`, `company_website`, `company_logo_url`, and `image_url` lack server-side URL scheme validation. `JobDetailPage.jsx` checks `mailto:`/`http` and otherwise prepends `https://`, which still permits malformed or unsafe schemes if manipulated before rendering or inside Markdown links.
  - **Medium:** `GET /api/jobs/:id` and `POST /api/jobs/:id/click` lack rate limiting or deduplication — repeated hits or bots inflate `views_count`, `apply_clicks`, and `job_analytics_events`.
  - **Medium:** `JobFormView.jsx` displays `"Status: Draft · Ready to publish"`, though it does not actually auto-save drafts; `POST /api/jobs` accepts arbitrary strings for `category` even if removed from `site_settings`.
  - **Low:** No confirmation/feedback when clicking `Apply on company site` if popup blockers block `window.open` (e.g., provide a direct `<a>` fallback or link).
- **Recommended Solution:** Enforce strict `http:` / `https:` (and `mailto:` for `apply_url`) validation in backend + frontend; add rate-limiting / lightweight bot filtering on view & click tracking; render `Apply on company site` as an accessible external anchor with `onClick` beacon/tracking (`navigator.sendBeacon` or non-blocking `fetch`) so popup blockers never block applications.

### 8. Existing Pages & Navigation
- **Classification:** **Partially implemented**
- **Affected Files:** `client/src/App.jsx`, `client/src/components/PublicLayout.jsx`
- **Current State:**
  - Public routes: `/`, `/jobs/:id`, `/companies`.
  - Admin routes: `/admin/login`, `/admin`, `/admin/jobs`, `/admin/jobs/new`, `/admin/jobs/:id/edit`, `/admin/companies`, `/admin/analytics`, `/admin/settings`.
- **Gaps & Severity:**
  - **Critical (AdSense & Compliance):** `/about`, `/privacy-policy`, `/terms`, `/disclaimer`, and `/contact` do not exist as real routes — only modal dialogs (`PublicLayout.jsx`) and footer contact links.
  - **High (SEO):** `<Route path="*" element={<Navigate to="/" replace />} />` (`App.jsx` line 154) turns every invalid URL or deleted job into a client-side redirect to `/` instead of rendering a proper 404 Not Found view (soft-404 risk).
  - **Medium:** Footer `GitHub` link (`PublicLayout.jsx` line 217) points to generic `https://github.com` instead of the actual repository URL or should be removed for a commercial `.in` job portal.
- **Recommended Solution:** Add dedicated routes for `/about`, `/privacy-policy`, `/terms`, `/disclaimer`, `/contact`, `/guides` (career resources), and a clean `NotFoundPage` (`*`) with helpful navigation.

### 9. Mobile Responsiveness
- **Classification:** **Partially implemented** / **Requires improvement** (Untested in real mobile viewport)
- **Affected Files:** `client/src/pages/HomePage.jsx`, `client/src/pages/admin/AdminJobsPage.jsx`, `client/src/pages/admin/AdminDashboardPage.jsx`, `client/src/components/PublicLayout.jsx`
- **Current State:**
  - Mobile filter toggle exists on `HomePage.jsx`; `AdminLayout.jsx` has a slide-over drawer.
- **Gaps & Severity:**
  - **High (UX on Mobile):** On screens `< lg`, `HomePage.jsx` hides the Right Sticky Preview Card (`hidden lg:block`), yet clicking a job card (`article onClick`) only sets `selectedJobId` without navigating or opening a mobile detail view (`HomePage.jsx` line 480). Mobile users tapping the card body see nothing happen unless they tap the title text link specifically.
  - **Medium:** On mobile (`< 640px`), the Navbar (`PublicLayout.jsx`) compresses Logo + `Jobs` + `Companies` + `Alerts` + `Saved` into a single `h-16` row, which can wrap or crowd on `320px–360px` Indian budget smartphones.
  - **Low:** Admin tables (`AdminJobsPage`, `AdminDashboardPage`) rely on horizontal scroll (`table-wrapper`) rather than stacked mobile cards, and no mobile viewport automated check has been executed.
- **Recommended Solution:** On `< lg` viewports, tapping a job card on `HomePage.jsx` should navigate directly to `/jobs/:id` (or show a clear `View details` CTA on every card); tighten mobile navbar spacing / add a compact mobile menu; verify at `360px`, `390px`, `768px`, and `1280px` via Playwright.

### 10. SEO Implementation
- **Classification:** **Missing** / **Requires improvement**
- **Affected Files:** `client/index.html`, `client/src/pages/HomePage.jsx`, `client/src/pages/JobDetailPage.jsx`, `client/src/pages/CompaniesPage.jsx`, `server/routes/rss.js`
- **Current State:**
  - Basic `<title>` and `<meta name="description">` in `client/index.html`.
  - Dynamic `document.title` per route (`HomePage`, `JobDetailPage`, `CompaniesPage`, Admin pages).
  - Working `/jobs.rss` XML RSS 2.0 feed (`server/routes/rss.js`).
- **Gaps & Severity:**
  - **Critical (Google for Jobs & Organic Search):** No `schema.org/JobPosting` JSON-LD structured data on job detail pages (`JobDetailPage.jsx`). For an Indian fresher/job portal, Google for Jobs rich results are a primary organic traffic driver.
  - **Critical (Crawling & Social Sharing):** Pure CSR SPA ships identical static HTML for every URL, so WhatsApp/Telegram/LinkedIn link previews on `/jobs/:id` show generic `Launchdesk — Every opening, one desk.` instead of the specific job title, salary, location, and cover image (`og:title`, `og:description`, `og:image`, `twitter:card`).
  - **High:** Missing `sitemap.xml` (dynamic XML sitemap listing all `Live` jobs, companies, categories, and static/guide pages) and `robots.txt` (allowing public pages while disallowing `/admin` and `/api`).
  - **High:** Missing `<link rel="canonical">` tags, dynamic `<meta name="description">` updates (including `settings.meta_description` which is currently unused on the frontend!), and `<meta name="robots" content="noindex, nofollow">` on `/admin/*`.
  - **Medium:** Numeric-only job URLs (`/jobs/1`) instead of keyword-rich slugs (`/jobs/1-senior-frontend-engineer-acme-labs-bengaluru`).
- **Recommended Solution:** Add a dynamic `GET /sitemap.xml` and `robots.txt`; inject `JobPosting` JSON-LD on job pages; implement slugged URLs (preserving `/jobs/:id` backward compatibility); add per-route canonical/meta/OG management plus lightweight SSR/edge bot pre-rendering so crawlers and WhatsApp previews receive full HTML metadata.

### 11. Website Performance
- **Classification:** **Already implemented** (bundle splitting & caching baseline) / **Requires improvement**
- **Affected Files:** `client/vite.config.js`, `client/src/App.jsx`, `client/src/lib/api.js`, `client/src/components/SavedJobsDrawer.jsx`, `server/server.js`, `server/routes/jobs.js`
- **Current State:**
  - `vite.config.js` splits `react`, `icons`, `http`; `App.jsx` lazy-loads routes (`43.96 kB` / `12.35 kB` gzip main entry chunk).
  - `api.js` implements `cachedGet` (15s TTL) + mutation invalidation + `AbortController` + 200–250ms search debouncing.
  - `server/routes/jobs.js` and `analytics.js` parallelize DB queries via `Promise.all` with DB indexes and `Cache-Control` headers.
- **Gaps & Severity:**
  - **Medium:** `server/server.js` has no `compression` middleware (uncompressed JSON/RSS payloads if proxy doesn't gzip).
  - **Medium:** `GET /api/jobs` returns full `description`, `responsibilities`, `requirements`, and `benefits` columns for all 50 listings on `HomePage.jsx` and up to 100 listings in `SavedJobsDrawer.jsx` (`limit: 100`), increasing payload size.
  - **Medium:** Uploaded images (`POST /api/upload`) are stored raw (up to 5 MB) without server-side resizing or WebP/AVIF conversion, and `<img>` elements on cards lack explicit `width`/`height` HTML attributes.
  - **Low:** Render free/starter instances cold-start after inactivity; `Neon` pooler + Express startup latency and Core Web Vitals (`LCP`, `INP`, `CLS`) have not been benchmarked in production.
- **Recommended Solution:** Add `compression` middleware on Express; project lightweight summary fields in list queries (`GET /api/jobs`) or support `?ids=` in `SavedJobsDrawer`; optimize/resize uploaded images (e.g., via `sharp` to WebP max 1200px) and add `width`/`height` attributes; run Lighthouse audits after deployment.

### 12. Security Vulnerabilities
- **Classification:** **Requires improvement**
- **Summary of Identified Risks:**
  1. **[CRITICAL] Shipped Admin Credentials in Client Code (`client/src/pages/admin/AdminLoginPage.jsx` lines 171–210):** Hardcodes `admin@company.com` / `Admin@123` and `editor@company.com` / `Editor@123` in public frontend code.
  2. **[HIGH] Insecure Default `JWT_SECRET` (`server/middleware/auth.js` line 3):** Hardcoded fallback secret `'launchdesk-dev-secret-change-in-production'`.
  3. **[HIGH] Missing HTTP Security Headers & Rate Limiting (`server/server.js`):** No `helmet`, no rate-limiting on `/api/auth/login`, `/api/alerts`, `/api/upload`, `/api/jobs/:id/click`.
  4. **[HIGH] Vulnerable `multer@1.x` (`server/package.json`):** Deprecated version with known CVEs.
  5. **[MEDIUM] SVG Upload Stored-XSS Risk (`server/routes/upload.js` line 13):** `file.mimetype.startsWith('image/')` permits `image/svg+xml` to be uploaded to the `public_read` S3 bucket and served directly with `Content-Type: image/svg+xml`.
  6. **[MEDIUM] URL Injection / Unsafe Links (`server/routes/jobs.js`, `JobDetailPage.jsx`):** No strict URL scheme allowlist (`http:`/`https:`/`mailto:`) on `apply_url`, `website`, `image_url`, `logo_url`.
  7. **[MEDIUM] `GET /api/users` lacks `requireOwner` (`server/routes/auth.js` line 73):** Editors can list all admin accounts.
  8. **[MEDIUM] JWT in `localStorage`/`sessionStorage` (`client/src/lib/api.js`):** Exposed if XSS occurs.
  9. **[MEDIUM] Error & CORS Hardening (`server/server.js`):** Localhost CORS regex `^https?:\/\/localhost(:\d+)?$` stays active in production; `/api/health` and global error handler return raw `err.message` in JSON responses.
  10. **[LOW] TLS Verification Disabled on PG Pool (`server/db/pool.js`):** `rejectUnauthorized: false` disables certificate verification.

### 13. Privacy & Legal Pages
- **Classification:** **Partially implemented** (2-sentence modal) / **Missing** (crawlable compliant pages)
- **Affected Files:** `client/src/components/PublicLayout.jsx` (lines 232–257), `client/src/App.jsx`
- **Gaps & Severity:**
  - **Critical:** No standalone `/privacy-policy`, `/terms`, `/disclaimer`, `/about`, or `/contact` pages.
  - **Critical (AdSense & DPDP Act 2023):** Privacy Policy modal omits:
    - What personal data is collected (`saved_searches.email`, IP/request logs, `job_analytics_events` telemetry, `localStorage` bookmarks).
    - Google AdSense third-party vendor cookie usage (`DoubleClick`/`DART`), personalized advertising disclosure, and user opt-out instructions.
    - India DPDP Act 2023 notice, consent wording on the Job Alerts form, retention policy, and grievance/deletion contact (`launchdesk.jobs@gmail.com`).
  - **High:** Missing Terms of Use and **Anti-Fraud / No-Fee Job Disclaimer** (essential for Indian fresher portals to warn candidates never to pay recruiters for interviews/offers and clarify Launchdesk is not the hiring employer).

### 14. Google AdSense Readiness
- **Classification:** **Missing** (High probability of rejection if submitted in current state)
- **AdSense Compliance Blockers:**
  1. **Critical — Crawlable Mandatory Pages Missing:** AdSense automated & manual reviewers require accessible standalone pages for **About Us**, **Contact Us**, **Privacy Policy** (with Google advertising cookie clauses), **Terms & Conditions**, and **Disclaimer**. Modals are invisible as separate URLs.
  2. **Critical — Thin Content / Low-Value Inventory:** Currently seeded with 5 Live jobs and brief bullet descriptions. Google AdSense routinely rejects new job aggregators/boards for *"Low value content"* unless they provide substantial original value (e.g., 15–25+ original in-depth career articles, fresher interview prep, resume templates, campus hiring guides, and detailed, original job summaries).
  3. **Critical — Empty Initial HTML (CSR SPA):** Without SSR or pre-rendering, Google's AdSense verification crawler may see an empty `<div id="root"></div>` or minimal static shell.
  4. **High — Missing `ads.txt` & Consent Management:** `client/public/ads.txt` does not exist; no Google CMP / cookie consent banner for international/EEA visitors; no designated, non-intrusive ad slot layout preserving CLS (`min-height` reserved containers) and avoiding ads near `Apply` buttons or inside `/admin/*` / `/admin/login`.
  5. **Medium — Navigation & Placeholder Cleanup:** Replace the generic `https://github.com` footer link (`PublicLayout.jsx` line 217) with real site links or remove it.

### 15. Production Deployment Configuration
- **Classification:** **Partially implemented**
- **Affected Files:** `client/vercel.json`, `client/vite.config.js`, `server/server.js`, `client/src/components/AlertModal.jsx`, `client/src/pages/admin/AdminSettingsPage.jsx`
- **Current State:**
  - `client/vercel.json` has SPA rewrite rules (`/(.*) -> /index.html`).
  - `server/server.js` binds to `process.env.PORT || 5000` and reads `process.env.FRONTEND_URL`.
  - `.gitignore` safely excludes `.env`, `.env.local`, `server/.env`, `.neon`, `node_modules/`, `client/dist/`.
- **Gaps & Severity:**
  - **High — Broken `/jobs.rss` Link in `AlertModal.jsx` (line 44):** Uses hardcoded `<a href="/jobs.rss">` instead of `getRssUrl()`. When frontend is hosted on `https://launchdesk.in` and backend on `https://api.launchdesk.in` (or Render), `/jobs.rss` hits Vercel's SPA rewrite (`index.html`) instead of the backend XML feed! (By contrast, `PublicLayout.jsx` and `AdminSettingsPage.jsx` correctly use `getRssUrl()`.)
  - **High — Missing Frontend Security & Cache Headers (`client/vercel.json`):** No `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or long-lived cache headers for `/assets/*`, nor proxy rewrites if serving `/jobs.rss` & `/sitemap.xml` directly from `https://launchdesk.in`.
  - **Medium — Missing `.env.example` & `render.yaml`:** No documented env template files (`client/.env.example`, `server/.env.example`) or Render blueprint (`render.yaml`).
  - **Medium — Missing Graceful Shutdown & Keep-Alive Docs:** `server/server.js` lacks `SIGTERM`/`SIGINT` handlers to close HTTP server & `pool.end()` cleanly on Render restarts.
  - **Medium — Custom `.in` Domain Configuration Gaps:** `FRONTEND_URL` in Render must include `https://launchdesk.in,https://www.launchdesk.in`, and `robots.txt` / `sitemap.xml` / RSS `<link>` URLs must point to the canonical `https://launchdesk.in` origin rather than the `.onrender.com` host.

---

## Prioritized Implementation Roadmap

### Phase 1 — Critical Security & Deployment Fixes (Must Do Before Public `.in` Launch)
1. **Remove Exposed Admin Credentials (`Critical`):** Delete the hardcoded credentials, `Fill` button, and password list in `client/src/pages/admin/AdminLoginPage.jsx`; fail fast in `server/middleware/auth.js` if `JWT_SECRET` is missing in production; restrict `GET /api/users` with `requireOwner`.
2. **Harden Backend & File Uploads (`High`):** Upgrade `multer` to `2.x`; add `helmet`, `compression`, and `express-rate-limit` in `server/server.js`; restrict `/api/upload` strictly to raster images (`png`, `jpeg`, `webp`, `avif` — block `svg`); validate `http:`/`https:`/`mailto:` URLs on job/company payloads with `zod`; disable localhost CORS regex when `NODE_ENV=production`; hide raw `err.message` in production error responses.
3. **Fix Production Routing & Config (`High`):** Fix `/jobs.rss` in `AlertModal.jsx` to use `getRssUrl()`; add `vercel.json` security/cache headers and `/sitemap.xml` / `/jobs.rss` rewrites to Render; add `server/.env.example`, `client/.env.example`, `render.yaml`, and graceful `SIGTERM` shutdown in `server/server.js`.
4. **Rotate Seeded Passwords:** Rotate `admin@company.com` / `editor@company.com` passwords in Neon `production` before public launch.

### Phase 2 — Legal, Privacy & AdSense Compliance Foundation
1. **Create Dedicated Crawlable Pages:** Build `/privacy-policy`, `/terms`, `/disclaimer` (including India anti-scam / zero-fee hiring notice), `/about`, and `/contact` (featuring WhatsApp community + `launchdesk.jobs@gmail.com` + contact/grievance info), and link them cleanly in the footer.
2. **Add AdSense & DPDP Act Disclosures:** Include Google AdSense cookie/DART disclosures, opt-out links, analytics disclosure, and explicit consent checkbox on the Job Alert form + unsubscribe endpoint (`GET /api/alerts/unsubscribe`).
3. **Add `NotFoundPage` (`*`)** instead of redirecting invalid URLs to `/` (prevents soft-404s).
4. **Fix Mobile UX & Rich Text Rendering:** Make mobile job cards navigate to `/jobs/:id` cleanly; render sanitized Markdown formatting in `JobDetailPage.jsx` instead of stripping it.

### Phase 3 — SEO, Google for Jobs & Pre-Rendering (India Organic Growth)
1. **Structured Data (`JobPosting` JSON-LD):** Output valid `schema.org/JobPosting` JSON-LD on every `/jobs/:id` page (`INR` salary, Indian city/Remote location, `validThrough`, `employmentType`, `hiringOrganization`).
2. **SEO URLs, Sitemaps & Meta Tags:** Support descriptive job slugs (`/jobs/:id-:slug`), dynamic `<link rel="canonical">`, `og:*` / Twitter tags, `noindex` on `/admin/*`, dynamic `GET /sitemap.xml`, and `client/public/robots.txt`.
3. **Bot Pre-Rendering / Dynamic Meta Injection:** Add lightweight server/edge HTML meta injection (or pre-rendering) so Googlebot, AdSense crawlers, and WhatsApp link previews see complete job titles, descriptions, OG images, and JSON-LD without requiring JS execution.
4. **Auto-Expiry & Email Alerts:** Automatically hide/expire jobs past `deadline` and wire transactional email delivery (Resend/Brevo) for saved alerts and expiry notifications.

### Phase 4 — Content Depth, Monetization & Verification
1. **Original Editorial Content for AdSense Approval:** Add a `/guides` (Career & Fresher Guides) module (e.g., 15–25 original Indian fresher resume, ATS, interview prep, internship, and salary guides) + curated India fresher/internship/city landing hubs (`/jobs/freshers`, `/jobs/internships`, `/jobs/bengaluru`, `/jobs/hyderabad`, `/jobs/remote`).
2. **AdSense Integration:** Add `client/public/ads.txt`, CMP consent banner, and reserved-height (`min-h`) AdSense slots placed away from primary `Apply` buttons and excluded from `/admin/*` and `/admin/login`.
3. **Full Verification Suite:** Run `npm audit`, Playwright cross-browser & mobile viewport (`360px` / `1280px`) E2E tests, `axe-core` accessibility checks, and Lighthouse Core Web Vitals checks (`LCP`, `INP`, `CLS`).

---

*End of audit. Awaiting your approval before implementing Phase 1 or any requested phase.*
