# Launchdesk

> **Every opening, one desk. Find it, track it, land it.**

Launchdesk is a full-stack job board and hiring management platform built with **React (Vite) + Tailwind CSS**, **Node.js + Express**, and **Neon (PostgreSQL + S3-compatible Object Storage)**.

Job seekers can search, filter, bookmark, and apply directly to company listings with **zero sign-up required**, while admins manage jobs, companies, cover images, analytics, RSS feeds, and site settings through a protected Admin Console.

---

## Tech Stack

- **Frontend (`client/`):** React 18, Vite 6, Tailwind CSS v4, React Router v6, Axios, Lucide Icons, Inter typography
- **Backend (`server/`):** Node.js, Express 4, `pg` (PostgreSQL pool), `bcryptjs`, `jsonwebtoken`, `multer`, `@aws-sdk/client-s3`
- **Database & Storage (Neon):**
  - Neon PostgreSQL (`neondb` on branch `production`)
  - Neon Object Storage (`uploads` bucket with `public_read` access for company logos, site logo, and job cover images)
- **Deployment Ready:** Vercel (`client/vercel.json` SPA rewrites) + Render (`server/server.js` with `PORT` & `FRONTEND_URL` CORS)

---

## Project Structure

```text
Launchdesk/
├── neon.ts                     # Neon IaC config (Postgres + Object Storage bucket)
├── .gitignore                  # Ignores .env, .env.local, server/.env, .neon, node_modules, dist
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── vercel.json             # SPA rewrite rules for Vercel
│   ├── vite.config.js          # Proxy (/api, /jobs.rss) & vendor chunk splitting
│   └── src/
│       ├── components/         # Navbar/Footer, AdminLayout, JobFormView, Modals, Drawers
│       ├── context/            # AuthContext, SavedJobsContext, SettingsContext
│       ├── lib/                # Axios client + cachedGet response cache, formatters
│       └── pages/              # Public board, Job details, Companies, Admin Console
└── server/                     # Express REST API & Neon DB scripts
    ├── server.js               # Express app entrypoint & /api/health
    ├── db/
    │   ├── pool.js             # Neon PostgreSQL connection pool
    │   └── init.js             # Idempotent schema migration & seed script
    ├── middleware/
    │   └── auth.js             # JWT verification & Owner role guard
    ├── routes/                 # auth, jobs, companies, upload, analytics, settings, rss
    └── test/
        ├── e2e.js              # End-to-end API & Neon Object Storage test suite
        └── run-e2e.js          # Isolated test runner (starts server + client + tests)
```

---

## Admin & Editor Access

The Admin Console is **not linked in the public navbar** and is accessed directly via URL:

- **Admin Console URL:** `http://localhost:5173/admin` (or `/admin/login`)

Initial admin accounts can be bootstrapped via [server/db/init.js](server/db/init.js) using `ADMIN_INIT_EMAIL` / `ADMIN_INIT_PASSWORD` and `EDITOR_INIT_EMAIL` / `EDITOR_INIT_PASSWORD` environment variables:

| Role | Permissions |
| :--- | :--- |
| **Owner** | Full access (jobs, companies, uploads, analytics, settings, add/remove admin users) |
| **Editor** | Manage jobs, companies, uploads, reports, analytics, and general settings |

> **Security Tip:** Never commit real passwords or `.env` files. Rotate any previously seeded development credentials before deploying publicly using **Settings → Admin users & roles** (Owner account).

---

## Features

### Public Job Seeker Experience (No Sign-Up Required)
- **Job Board (`/`):** Search by title/skill/company and location, filter by Job Type (`Full-time`, `Part-time`, `Internship`, `Contract`), Work Mode (`Remote`, `Hybrid`, `On-site`), Experience (`Fresher`, `1-3 yrs`, `3-6 yrs`, `6+ yrs`), Posted timeframe (`24h`, `7d`, `30d`), Category, or Company, plus live job count, sorting (`Newest`, `Salary: High to Low`, `Deadline`), and a sticky right-hand role preview panel.
- **Job Cover Images:** Job listings support cover/banner images uploaded to Neon Object Storage, displayed across job feed cards, the sticky preview panel, the job details page, similar jobs, and the Saved Jobs drawer.
- **Job Details (`/jobs/:id`):** Breadcrumbs, cover image, structured sections (*About the role*, *Responsibilities*, *Requirements & skills*, *Benefits & hiring process* stepper), Job Facts, Similar Jobs, Share link copy, and direct `Apply on company site` click tracking.
- **Saved Jobs & Email Alerts:** Bookmark jobs locally in `localStorage` via the Saved Jobs drawer, or save searches for email notifications (`POST /api/alerts`).
- **Companies Directory (`/companies`):** Browse companies with open role counts and jump straight to each company's open listings.
- **Footer & Contact:** Includes direct **WhatsApp** (`https://chat.whatsapp.com/J7rOir9g3QS5zuOacnFCp6?s=cl&p=a&iam=2`) and **Email** (`mailto:launchdesk.jobs@gmail.com`) contact links alongside About, Privacy, GitHub, and live **RSS Feed** (`/jobs.rss`).

### Protected Admin Console (`/admin/*`)
- **Dashboard (`/admin`):** 4 KPI cards (`Live jobs`, `Drafts`, `Views this week`, `Apply clicks`), Recent Jobs table with thumbnails, and **Needs attention** panel (expiring jobs, unpublished drafts, missing apply links).
- **All Jobs (`/admin/jobs`):** Search, status/category filters, bulk close (`Close selected`), real CSV export (`Export CSV`), and pagination.
- **Post / Edit Job (`/admin/jobs/new`, `/admin/jobs/:id/edit`):** Split-screen 4-section form with rich text toolbar, company selector/creator, company logo upload, **Job cover image** upload/URL + live preview card and full Preview modal.
- **Companies (`/admin/companies`):** Search, create, and edit companies with logo uploads to Neon Object Storage.
- **Analytics (`/admin/analytics`):** `7d` / `30d` toggle, KPI summary (`Views`, `Apply clicks`, `Click-through %`, `New jobs`), daily views bar chart, Top Jobs ranking, and Traffic Sources breakdown (`Search`, `Direct`, `Social`, `RSS`).
- **Settings (`/admin/settings`):** Edit site name, tagline, logo, job categories, admin users & roles, expiry alerts toggle, meta description, and test `/jobs.rss`.

---

## Local Setup & Running the Project

### 1. Environment Variables
Create `server/.env` (excluded from Git via `.gitignore`; never commit real credentials):

```env
DATABASE_URL="postgresql://<user>:<password>@<neon-host>/neondb?sslmode=require"
DATABASE_URL_UNPOOLED="postgresql://<user>:<password>@<neon-unpooled-host>/neondb?sslmode=require"
AWS_ACCESS_KEY_ID="<neon-storage-access-key>"
AWS_SECRET_ACCESS_KEY="<neon-storage-secret-key>"
AWS_ENDPOINT_URL_S3="https://<branch-id>.storage.<region>.aws.neon.tech"
AWS_REGION="ap-southeast-1"
NEON_BUCKET_NAME="uploads"

JWT_SECRET="replace-with-strong-random-secret"
PORT=5000
FRONTEND_URL="http://localhost:5173"
```

*(If using the Neon CLI, `neon deploy` / `neon env pull` writes the Neon variables into `.env.local`.)*

### 2. Install Dependencies
```bash
npm install --prefix server
npm install --prefix client
```

### 3. Initialize & Seed Database
```bash
npm run db:init --prefix server
```

### 4. Start Backend & Frontend (Two Terminals)
Terminal 1 (`server/`):
```bash
cd server
npm start
```
*(Or `npm run dev` for watch mode; runs on `http://localhost:5000`.)*

Terminal 2 (`client/`):
```bash
cd client
npm run dev
```
*(Runs on `http://localhost:5173` and proxies `/api` and `/jobs.rss` to port `5000`.)*

---

## Build & End-to-End Testing

```bash
# Production frontend build (code-split chunks in client/dist/)
npm run build --prefix client

# Isolated E2E test suite (runs backend on :5055, frontend on :5179, tests Neon DB + Object Storage + RSS + CSV)
node server/test/run-e2e.js
```

---

## Key API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies Express & Neon PostgreSQL connectivity |
| `POST` | `/api/auth/login` | Public | Authenticates admin/editor and returns JWT |
| `GET` | `/api/auth/me` | Admin | Returns current authenticated user |
| `GET` | `/api/jobs` | Public / Admin | Filtered, sorted, paginated jobs |
| `GET` | `/api/jobs/:id` | Public / Admin | Job details + similar jobs (tracks view) |
| `POST` | `/api/jobs/:id/click` | Public | Tracks `apply_click` analytics event |
| `POST` / `PUT` / `DELETE` | `/api/jobs` / `/api/jobs/:id` | Admin | Create, update, or delete job listings |
| `POST` | `/api/jobs/bulk-close` | Admin | Bulk close selected job IDs |
| `GET` | `/api/jobs/export/csv` | Admin | Download filtered jobs as CSV |
| `GET` / `POST` / `PUT` | `/api/companies` | Public / Admin | List, create, and edit companies |
| `POST` | `/api/upload` | Admin | Upload image to Neon Object Storage (`uploads`) |
| `GET` | `/api/analytics` | Admin | KPIs, daily views chart, top jobs, traffic sources, alerts |
| `GET` / `PUT` | `/api/settings` | Public / Admin | Site branding, categories, SEO & expiry settings |
| `POST` | `/api/alerts` | Public | Save job seeker search alert subscription |
| `GET` | `/jobs.rss` | Public | Live XML RSS 2.0 feed of all `Live` jobs |

---

## Deployment Notes

- **Frontend (Vercel):** Deploy `client/` with build command `npm run build`, output directory `dist`, and environment variable `VITE_API_URL=https://<your-render-backend-url>`. SPA routing is handled by [client/vercel.json](client/vercel.json).
- **Backend (Render):** Deploy `server/` with start command `npm start`, setting `DATABASE_URL`, `AWS_*`, `NEON_BUCKET_NAME=uploads`, `JWT_SECRET`, and `FRONTEND_URL=https://<your-vercel-domain>`.
- **Private Git Push Checklist:** `.gitignore` already excludes `.env`, `.env.local`, `server/.env`, `.neon`, `node_modules/`, and `client/dist/`. Verify with `git status` before committing so no credentials are pushed.

---

## Recent Updates Log

- Removed the public **Admin sign in** button from the top navbar (admin console remains accessible via `/admin` and `/admin/login`).
- Added a structured public footer with a **Contact** section (WhatsApp community link + `launchdesk.jobs@gmail.com` mail link).
- Added **Job cover image** uploads (`image_url` in PostgreSQL + Neon Object Storage) displayed on job cards, preview panel, job details, similar jobs, saved drawer, and admin tables.
- Added full-stack performance optimizations: route-level `React.lazy` code-splitting, Vite vendor chunking, client-side `cachedGet` + `AbortController` + debounced searches, CSS `content-visibility: auto`, parallel SQL queries (`Promise.all`), DB filter indexes, and `Cache-Control` headers.
- Added brand JPG assets in `brand/`: [launchdesk-logo.jpg](brand/launchdesk-logo.jpg) (1024×1024 logo mark) and [launchdesk-whatsapp-logo.jpg](brand/launchdesk-whatsapp-logo.jpg) (1024×1024 WhatsApp group icon with **Launchdesk** + lowercase `jobs` tucked below the right end).
- Updated [LaunchdeskLogo.jsx](client/src/components/LaunchdeskLogo.jsx) wordmark with two-tone **Launch** (`#0F172A`) + **desk** (`#4F46E5`), a subtle hairline underline, and tracked lowercase `jobs` (`#059669`) tucked at the bottom-right end.
- Added Launchdesk favicons in `client/public/` (`favicon.svg`, `favicon-32x32.png`, `apple-touch-icon.png`) and linked them in [client/index.html](client/index.html).
