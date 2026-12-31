# Launchdesk — Google AdSense Readiness & Policy Report

**Assessment Date:** 2026-12-30  
**Status:** Pre-deployment AdSense engineering complete (`ADSENSE_ENABLED=false`, `ADSENSE_PUBLISHER_ID=` unset — live ads disabled by default).

---

## 1. Completed Technical & Policy Requirements

| Requirement | Implementation Summary | Verified Files |
| :--- | :--- | :--- |
| **1. Privacy & Cookie Disclosures** | Updated Privacy Policy and Cookie Policy with explicit disclosure of Google & third-party advertising cookies (`__gads`, `__gpi`), opt-out links (`Google Ads Settings`, `aboutads.info`), Google's official *"How Google uses information from sites or apps that use our services"* link (`https://policies.google.com/technologies/partner-sites`), and dynamic live-status note (`SITE_META.adsenseStatusNote`). | [PrivacyPolicyPage.jsx](client/src/pages/info/PrivacyPolicyPage.jsx), [CookiePolicyPage.jsx](client/src/pages/info/CookiePolicyPage.jsx), [siteMeta.js](client/src/config/siteMeta.js) |
| **2. Consent / CMP Readiness** | Documented Google's EU User Consent Policy and Google-certified CMP requirements (EEA/UK/Switzerland) plus Indian DPDP Act notice in Privacy Policy and Cookie Policy. Live ads and ad cookies remain inactive until enabled. | [PrivacyPolicyPage.jsx](client/src/pages/info/PrivacyPolicyPage.jsx), [CookiePolicyPage.jsx](client/src/pages/info/CookiePolicyPage.jsx) |
| **3. Genuine Listings & Original Content** | Job schema and UI display verified compensation flags (`salary_verified`), clear third-party source attribution (`is_third_party`, `source_name`, `source_url`), `last_verified_at` timestamps, original candidate guidance (`editorial_guidance`), and expired/closed state handling without fabricating missing salaries or hiring steps. | [JobDetailPage.jsx](client/src/pages/JobDetailPage.jsx), [HomePage.jsx](client/src/pages/HomePage.jsx) |
| **4. Navigation & Essential Pages** | All 8 trust/legal pages (`/about`, `/contact`, `/privacy-policy`, `/terms`, `/disclaimer`, `/cookie-policy`, `/faq`, `/report-job`) plus `/companies` and `/jobs/:id` are linked in the footer and publicly accessible without login. | [PublicLayout.jsx](client/src/components/PublicLayout.jsx), [App.jsx](client/src/App.jsx) |
| **5. Crawler Access** | `robots.txt` explicitly permits `Googlebot`, `Mediapartners-Google` (AdSense crawler), and `AdsBot-Google` on public pages and public read APIs while blocking `/admin*` and private APIs; dynamic `/sitemap.xml` includes valid public routes and active `Live` jobs. | [robots.txt](client/public/robots.txt), [seo.js](server/routes/seo.js) |
| **6. Safe Reusable `<AdSlot />` Component** | Minimal responsive ad container with reserved `minHeight` (prevents CLS), clear `"Advertisement"` label, single `adsbygoogle.push({})` per mount (no auto-refresh, forced clicks, redirects, or pop-ups), and hard suppression when disabled or on `/admin*`, `/404`, `/report-job`, loading, error, or closed/expired states. | [AdSlot.jsx](client/src/components/AdSlot.jsx), [HomePage.jsx](client/src/pages/HomePage.jsx), [JobDetailPage.jsx](client/src/pages/JobDetailPage.jsx) |
| **7. Independent Site Verification Toggle** | `ADSENSE_ENABLED=false` and `ADSENSE_PUBLISHER_ID=` are configured cleanly in env templates (`client/.env.example`, `server/.env.example`). When a valid `ca-pub-\d{16}` publisher ID is set, `vite.config.js` (`transformIndexHtml`) and `main.jsx` (`syncAdSenseVerificationMeta()`) inject `<meta name="google-adsense-account">` into `<head>` **even while `ADSENSE_ENABLED=false`**, leaving `adsbygoogle.js` unloaded until `ADSENSE_ENABLED=true`. | [adsense.js](client/src/lib/adsense.js), [vite.config.js](client/vite.config.js), [main.jsx](client/src/main.jsx), [client/.env.example](client/.env.example), [server/.env.example](server/.env.example) |
| **8. `ads.txt` Mechanism** | Backend `GET /ads.txt` (proxied in Vite dev) serves the authorized seller entry from `ADSENSE_ADS_TXT_LINE` or `ADSENSE_PUBLISHER_ID` once provided, returning `404` while unconfigured so no invented publisher ID is ever published. | [seo.js](server/routes/seo.js), [vite.config.js](client/vite.config.js) |

---

## 2. Policy Risks & Content Review

1. **Low-Value / Thin Content Rejection Risk (Important):**
   Google AdSense frequently rejects job boards that contain only short, aggregated listings or default demo items. Before submitting your AdSense application:
   - Replace all seeded demo listings (`Acme Labs`, `Northwind`, etc.) with real, active, verified Indian job openings.
   - Populate `editorial_guidance` cleanly on job postings with concise original notes for candidates (eligibility context, application tips, verification summary) so every job page offers unique editorial value beyond external job text.
2. **Pure Client-Side Rendering (CSR) Consideration:**
   Because the React + Vite frontend hydrates via `/api/*`, Google's Chromium crawler and AdSense crawler can render public pages as long as `/api/jobs`, `/api/companies`, and `/api/settings` remain fast and unblocked. Ensure Render cold starts do not cause API timeouts when AdSense reviewers crawl pages.
3. **Regional Consent / CMP Requirement:**
   If you serve visitors in the **EEA, UK, or Switzerland**, Google requires a **Google-certified Consent Management Platform (CMP)** integrated with IAB TCF before personalized ads are served. Do not enable personalized AdSense in those regions without activating Google's Privacy & Messaging CMP (or a certified third-party CMP).

---

## 3. Remaining Pre-Application Blockers

These items require manual completion by you before applying to AdSense:

1. **Custom Domain & Production Hosting:** Purchase your `.in` domain, deploy backend (`server/`) on Render and frontend (`client/`) on Vercel/static hosting, and set `VITE_SITE_URL`, `PUBLIC_SITE_URL`, and `FRONTEND_URL` to your HTTPS production domain.
2. **Complete Operator Legal Placeholders ([siteMeta.js](client/src/config/siteMeta.js)):** Replace `[OPERATOR_OR_COMPANY_LEGAL_NAME]`, `[CITY, STATE, INDIA]`, `[GRIEVANCE_OFFICER_NAME]`, `[CITY / STATE COURTS, INDIA]`, and `[EFFECTIVE_DATE ...]` (plus `[RETENTION_PERIOD ...]` in [PrivacyPolicyPage.jsx](client/src/pages/info/PrivacyPolicyPage.jsx)) so legal pages contain zero placeholder brackets.
3. **Rotate Default Admin Credentials:** Change the previously seeded `Owner` and `Editor` credentials in Neon `production` (per [SECURITY_REPORT.md](SECURITY_REPORT.md)).
4. **Replace Seeded Sample Jobs with Real Verified Content:** Ensure an active catalog of genuine, unexpired job listings with substantial descriptions and original editorial guidance is live before submitting for review.

---

## 4. Manual Steps After Deployment

1. **Configure Frontend Host Routing ([vercel.json](client/vercel.json)):**
   Add rewrites on Vercel forwarding `/sitemap.xml`, `/jobs.rss`, and `/ads.txt` to your Render backend URL (or deploy static `client/public/ads.txt` directly once Google gives you the line).
2. **Verify Site Ownership in Google AdSense (Keep Ads Off First):**
   - Create/sign in to your Google AdSense account and add your live domain.
   - Set `ADSENSE_PUBLISHER_ID=ca-pub-<your-16-digit-id>` in your frontend (and backend) environment variables while keeping **`ADSENSE_ENABLED=false`**, then redeploy.
   - Confirm `<meta name="google-adsense-account" content="ca-pub-...">` appears in the page `<head>` and `/ads.txt` returns `google.com, pub-<your-16-digit-id>, DIRECT, f08c47fec0942fa0`.
   - Click **Verify** and **Request review** inside AdSense.
3. **Configure Consent & Enable Live Ads After Approval:**
   - Enable Google's Privacy & Messaging CMP (or a Google-certified CMP) inside your AdSense dashboard for EEA/UK/Switzerland traffic and review Indian DPDP Act requirements with counsel.
   - Create responsive Display ad units in AdSense and set `ADSENSE_SLOT_FEED=<unit_id>` and `ADSENSE_SLOT_DETAIL=<unit_id>` in frontend hosting env.
   - Flip `ADSENSE_ENABLED=true` and redeploy.

---

## 5. Verification Results (Pre-Report)

- **`npm run build --prefix client`:** Exited `0` (`14.83s`, 1680 modules).
- **`node server/test/security-checks.js`:** Exited `0` — confirmed `dist/index.html` emits no `googlesyndication.com` script and no `google-adsense-account` meta tag while `ADSENSE_PUBLISHER_ID` is unset and `ADSENSE_ENABLED=false`.
- **`node server/test/run-e2e.js`:** Exited `0` — passed all 10 integration & security suites, including `GET /ads.txt` returning `404` while unconfigured and `GET /robots.txt` permitting `Mediapartners-Google`.
- **Headless Chromium verification (`ui-viewport-test.js`):** Exited `0` across `360px`–`1440px` — verified zero `<script src*="googlesyndication.com">` and zero `<aside aria-label="Advertisement">` elements on `/`, `/jobs/1`, `/jobs/5`, and `/admin/login`, plus verified Google's `partner-sites` notice link on `/privacy-policy`.
