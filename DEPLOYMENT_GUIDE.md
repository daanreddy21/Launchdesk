# Launchdesk — Production Deployment Guide

This guide covers the lowest-cost, commercially compliant production architecture for **Launchdesk**, verified against current provider terms (December 2026) and your existing Express + React/Vite + Neon PostgreSQL stack.

---

## 1. Recommended Lowest-Cost Commercial Architecture

Because Launchdesk is intended for monetization with **Google AdSense**, hosting commercial terms matter:

| Layer | Service & Plan | Commercial & AdSense Terms | Monthly Cost | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend (`client/`)** | **Cloudflare Pages (Free)** | **Commercial use & AdSense permitted**; unlimited static bandwidth, 500 builds/mo, free SSL | **\$0/mo** | **Recommended over Vercel Hobby**, whose Terms strictly prohibit commercial use / Google AdSense (Vercel Pro costs \$20/mo). |
| **Backend (`server/`)** | **Render Web Service (Starter)** | Commercial production permitted; **always-on (no 15-min sleep / cold starts)** | **\$7/mo** | Avoid Render Free for production: Render states Free instances sleep after 15m inactivity (30–60s cold starts) and are not for production. |
| **Database & Storage** | **Neon PostgreSQL (Free → Launch)** | Commercial use permitted (100 CU-hrs/mo, 1 GB storage, 5 GB egress, 6h history) | **\$0/mo** | Pay-as-you-go Launch has no monthly minimum when scaling beyond Free limits. |
| **Domain** | **Custom `.in` Domain** | Your domain registrar | **~₹500–₹900/yr** | Connect apex + `www` to Cloudflare Pages and `api.<your-domain>` to Render. |

**Total Minimum Production Stack:** **\$7/month** (+ domain registration), saving \$20/month compared to Vercel Pro. *(Note: `client/vercel.json` is also maintained if you ever upgrade to Vercel Pro.)*

---

## 2. Pre-Deployment Checklist (Neon PostgreSQL)

1. **Verify Project & Branch:** Project `Launchdesk` (`dawn-lab-11796385`, `aws-ap-southeast-1`, Postgres 18), branch `production`.
2. **Collect Connection Strings & Object Storage Credentials:**
   ```bash
   # Pooled runtime string (-pooler host) -> use for DATABASE_URL on Render
   neon connection-string production --project-id dawn-lab-11796385 --pooled

   # Direct non-pooled string -> use for DATABASE_URL_UNPOOLED (migrations & pg_dump)
   neon connection-string production --project-id dawn-lab-11796385
   ```
   Retrieve Object Storage S3 credentials (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, bucket `uploads`) from the Neon Console under **Object Storage**.
3. **Run Safe Schema Migrations (Before Deploying Backend):**
   Always test migrations first on an isolated copy-on-write Neon branch, then apply to `production` via the **direct** unpooled string:
   ```bash
   # 1. Test on isolated branch first
   neon branches create --project-id dawn-lab-11796385 --parent production --name predeploy-test
   # Run node server/db/init.js with DATABASE_URL_UNPOOLED set to predeploy-test, then delete:
   neon branches delete --project-id dawn-lab-11796385 predeploy-test

   # 2. Apply idempotent schema updates to production (preserves existing records)
   cd server && npm run db:init
   ```
4. **Rotate Seeded Admin Credentials Immediately:**
   Sign in to `/admin/login`, go to **Settings → Admin users & roles** (as Owner), create new Owner/Editor accounts with strong unique passwords, and delete the old seeded `admin@company.com` / `editor@company.com` accounts (or update hashes directly via SQL).

---

## 3. Backend Deployment (Render Starter)

A blueprint is included at [render.yaml](render.yaml).

### Render Service Settings
- **Root Directory:** `server`
- **Runtime:** `Node`
- **Plan:** `Starter` (`0.5 vCPU / 512 MB`)
- **Build Command:** `npm install --omit=dev`
- **Start Command:** `npm start` (`node server.js`)
- **Health Check Path:** `/api/health`

### Required Render Environment Variables
| Variable Name | Value / Source | Required |
| :--- | :--- | :--- |
| `NODE_ENV` | `production` | **Yes** |
| `PORT` | `5000` (or Render default) | **Yes** |
| `DATABASE_URL` | Neon pooled (`-pooler`) PostgreSQL URI (`?sslmode=verify-full&channel_binding=require`) | **Yes** |
| `DATABASE_URL_UNPOOLED` | Neon direct PostgreSQL URI | **Yes** (migrations) |
| `AWS_ACCESS_KEY_ID` | Neon Object Storage key ID | **Yes** |
| `AWS_SECRET_ACCESS_KEY` | Neon Object Storage secret | **Yes** |
| `AWS_ENDPOINT_URL_S3` | `https://<branch-id>.storage.ap-southeast-1.aws.neon.tech` | **Yes** |
| `AWS_REGION` | `ap-southeast-1` | **Yes** |
| `NEON_BUCKET_NAME` | `uploads` | **Yes** |
| `JWT_SECRET` | Random 32+ byte secret (`openssl rand -hex 32`) | **Yes** (fails closed in prod if `< 32` chars) |
| `FRONTEND_URL` | `https://<your-domain.in>,https://www.<your-domain.in>` | **Yes** (CORS allowlist) |
| `PUBLIC_SITE_URL` | `https://<your-domain.in>` | **Yes** (sitemap/robots base URL) |
| `ADSENSE_ENABLED` | `false` (enable only after AdSense approval) | **Yes** |
| `ADSENSE_PUBLISHER_ID` | Empty until AdSense gives `ca-pub-...` | Optional until verification |
| `ADSENSE_ADS_TXT_LINE` | Exact `ads.txt` entry once issued by Google | Optional until verification |

Verify backend health after deploy:
`curl -fsS https://api.<your-domain.in>/api/health` -> expects `{"status":"ok","service":"launchdesk-api","database":"connected",...}`.

---

## 4. Frontend Deployment (Cloudflare Pages — Free Commercial Tier)

### Build Settings
- **Framework Preset:** `Vite` (or `None`)
- **Root Directory:** `client`
- **Build Command:** `npm install && npm run build`
- **Build Output Directory:** `dist`
- **SPA Routing & Headers Included Automatically:** [client/public/_redirects](client/public/_redirects) (`/* /index.html 200`) and [client/public/_headers](client/public/_headers) (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, immutable `/assets/*` cache). *(Vercel Pro alternative uses [client/vercel.json](client/vercel.json).)*

### Required Frontend Build Environment Variables
| Variable Name | Value / Example | Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | `https://api.<your-domain.in>` | Points Axios, RSS links, and auth calls to Render API |
| `VITE_SITE_URL` | `https://<your-domain.in>` | Used for `<link rel="canonical">` and `JobPosting` JSON-LD `url` |
| `ADSENSE_ENABLED` | `false` | Keep `false` until Google approves the site |
| `ADSENSE_PUBLISHER_ID` | *(empty initially)* | Set `ca-pub-...` when connecting site to AdSense for `<meta name="google-adsense-account">` verification |
| `ADSENSE_SLOT_FEED` | *(empty initially)* | Feed responsive unit slot ID after AdSense approval |
| `ADSENSE_SLOT_DETAIL` | *(empty initially)* | Detail page responsive unit slot ID after AdSense approval |

> **Important Build Note:** `VITE_*` and `ADSENSE_*` variables are baked at **build time** by Vite. Trigger a new Cloudflare Pages deployment whenever you change them.

---

## 5. Custom `.in` Domain, DNS & Crawler Endpoints Connection

1. Delegate your `.in` domain's nameservers to **Cloudflare DNS** (Free) for instant TLS, DDoS protection, and Pages apex (`yourdomain.in`) CNAME flattening.
2. In **Cloudflare Pages → Custom domains**, attach `yourdomain.in` and `www.yourdomain.in` (redirect `www` → apex via Cloudflare Bulk Redirects/Page Rules for clean SEO canonicals).
3. In **Render → Custom Domains**, add `api.<your-domain.in>` and create the `CNAME` DNS record in Cloudflare (set Proxy status to **DNS Only** during initial TLS certificate issuance, or Full Strict SSL once issued).
4. **Expose `/sitemap.xml`, `/jobs.rss`, and `/ads.txt` on the Root Domain:**
   - Because Cloudflare Pages serves static files (`client/public/`), either:
     - **Option A (Recommended):** Add a Cloudflare URL Rewrite / Worker Route or Render Origin Rule mapping `https://<your-domain.in>/sitemap.xml`, `/jobs.rss`, and `/ads.txt` to `https://api.<your-domain.in>/...` (keeps `https://<your-domain.in>/robots.txt` valid with `Sitemap: https://<your-domain.in>/sitemap.xml`), **OR**
     - **Option B:** Place static `ads.txt` in `client/public/ads.txt` once approved and submit `https://api.<your-domain.in>/sitemap.xml` directly in Google Search Console (and append `Sitemap: https://api.<your-domain.in>/sitemap.xml` to `client/public/robots.txt`).
5. **Update Operator Legal Placeholders** in [client/src/config/siteMeta.js](client/src/config/siteMeta.js) and [client/src/pages/info/PrivacyPolicyPage.jsx](client/src/pages/info/PrivacyPolicyPage.jsx) before launch.

---

## 6. Rollback Procedures

1. **Frontend Rollback (Cloudflare Pages):** Open **Deployments** in Cloudflare Pages, locate the previous verified build, and click **Rollback to this deployment** (instant edge switch).
2. **Backend Rollback (Render):** Open **Events / Deploys** on `launchdesk-api`, select the last known good deploy commit, and click **Rollback / Redeploy**.
3. **Database Rollback (Neon):**
   - For immediate recovery within **6 hours** (Free plan retention window): use **Neon Console → Branches → Restore** or create a recovery branch at a timestamp prior to the bad change (`neon branches restore`).
   - Always take a logical backup before major data or schema releases using the direct endpoint:
     ```bash
     pg_dump "$DATABASE_URL_UNPOOLED" -Fc -f launchdesk-backup-$(date +%Y%m%d).dump
     ```
