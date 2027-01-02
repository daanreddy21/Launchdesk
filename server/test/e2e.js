const assert = require('assert');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const API_BASE = process.env.API_URL || 'http://127.0.0.1:5000';
const FRONTEND_BASE = process.env.FRONTEND_URL || 'http://127.0.0.1:5173';

// 1x1 transparent PNG bytes
const SAMPLE_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function runTests() {
  console.log(`\n--- Launchdesk End-to-End Integration Tests ---`);
  console.log(`Backend:  ${API_BASE}`);
  console.log(`Frontend: ${FRONTEND_BASE}\n`);

  // 1. Health check
  const healthRes = await fetch(`${API_BASE}/api/health`);
  assert.strictEqual(healthRes.status, 200, 'Health endpoint should return 200');
  const health = await healthRes.json();
  assert.strictEqual(health.status, 'ok');
  assert.strictEqual(health.database, 'connected');
  console.log('✓ 1. GET /api/health connected to Neon PostgreSQL');

  // 2. Frontend dev server & proxy check
  const feRes = await fetch(`${FRONTEND_BASE}/`);
  assert.strictEqual(feRes.status, 200, 'Frontend root should return 200');
  const feHtml = await feRes.text();
  assert(feHtml.includes('Launchdesk'), 'Frontend HTML should include Launchdesk');
  const feProxyRes = await fetch(`${FRONTEND_BASE}/api/health`);
  assert.strictEqual(feProxyRes.status, 200, 'Frontend /api proxy should reach backend');
  console.log('✓ 2. Frontend server running & /api proxy verified');

  // 3. Admin login with seeded credentials
  const loginRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@company.com', password: 'Admin@123', rememberMe: true }),
  });
  assert.strictEqual(loginRes.status, 200, 'Admin login should succeed');
  const loginData = await loginRes.json();
  assert(loginData.token, 'JWT token must be returned');
  assert.strictEqual(loginData.user.email, 'admin@company.com');
  assert.strictEqual(loginData.user.role, 'Owner');
  const token = loginData.token;

  const meRes = await fetch(`${API_BASE}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(meRes.status, 200);
  console.log('✓ 3. POST /api/auth/login & GET /api/auth/me verified (admin@company.com)');

  // Cleanup any stale E2E jobs from prior interrupted runs
  const staleRes = await fetch(`${API_BASE}/api/jobs?status=All&q=${encodeURIComponent('(E2E)')}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const staleData = await staleRes.json();
  for (const sj of staleData.jobs || []) {
    await fetch(`${API_BASE}/api/jobs/${sj.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  // 4. Public job listings, expiration exclusion, & SQL filters
  const publicJobsRes = await fetch(`${API_BASE}/api/jobs`);
  assert.strictEqual(publicJobsRes.status, 200);
  const publicJobsData = await publicJobsRes.json();
  assert(publicJobsData.jobs.length >= 1, 'Should have active non-expired Live jobs');
  assert(
    publicJobsData.jobs.every((j) => j.status === 'Live' && !j.is_expired),
    'Public /api/jobs should only return non-expired Live jobs'
  );

  const adminJobsRes = await fetch(`${API_BASE}/api/jobs?status=All`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(adminJobsRes.status, 200);
  const adminJobsData = await adminJobsRes.json();
  assert(adminJobsData.jobs.length >= 5, 'Admin /api/jobs should show all seeded jobs');

  const filteredRes = await fetch(`${API_BASE}/api/jobs?work_mode=Hybrid&category=Engineering`);
  assert.strictEqual(filteredRes.status, 200);
  const filteredData = await filteredRes.json();
  assert(filteredData.jobs.length >= 1, 'Filtered Engineering + Hybrid query should return matches');
  assert(
    filteredData.jobs.every((j) => j.work_mode === 'Hybrid' && j.category === 'Engineering'),
    'All returned jobs must match work_mode=Hybrid and category=Engineering'
  );
  console.log(`✓ 4. GET /api/jobs & filters (work_mode=Hybrid, category=Engineering -> ${filteredData.jobs.length} matches)`);

  // 5. Upload sample image to Neon Object Storage
  const pngBuffer = Buffer.from(SAMPLE_PNG_BASE64, 'base64');
  const formData = new FormData();
  formData.append('file', new Blob([pngBuffer], { type: 'image/png' }), 'e2e-logo.png');

  const uploadRes = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  assert.strictEqual(uploadRes.status, 201, 'Upload to Neon Object Storage should return 201');
  const uploadData = await uploadRes.json();
  assert(uploadData.url && uploadData.key, 'Upload response must contain url and key');

  const verifyObjRes = await fetch(uploadData.url);
  assert.strictEqual(
    verifyObjRes.status,
    200,
    `Uploaded Neon Object Storage URL should be publicly readable (got ${verifyObjRes.status} for ${uploadData.url})`
  );
  console.log(`✓ 5. POST /api/upload verified with Neon Object Storage (${uploadData.url})`);

  // 6. Create job -> Verify new fields -> Duplicate check -> Verification -> Update -> View/Click -> Analytics & RSS
  const futureDeadline = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const yesterdayDeadline = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

  // 6a. Validation check: reject javascript: apply_url
  const badUrlRes = await fetch(`${API_BASE}/api/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Invalid URL Test',
      company_name: 'Acme Labs',
      location: 'Remote',
      description: 'Testing strict URL rejection.',
      apply_url: 'javascript:alert(1)',
      status: 'Live',
    }),
  });
  assert.strictEqual(badUrlRes.status, 400, 'Invalid javascript: apply_url must return 400');

  const createRes = await fetch(`${API_BASE}/api/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Staff Platform Engineer (E2E)',
      company_name: 'Acme Labs',
      company_logo_url: uploadData.url,
      category: 'Engineering',
      work_mode: 'Remote',
      job_type: 'Full-time',
      experience_level: '6+ yrs',
      location: 'Remote',
      openings: 1,
      salary_min: 4000000,
      salary_max: 5500000,
      salary_display: '₹40–55L',
      salary_verified: true,
      skills: ['Node.js', 'PostgreSQL', 'Neon'],
      education: 'B.E / B.Tech',
      eligibility: '6+ years backend engineering experience.',
      application_process: 'Application review\nTechnical screen\nSystem design',
      editorial_guidance: 'Highlight distributed Postgres tuning experience.',
      description: 'E2E automated verification test role.',
      responsibilities: 'Verify live database writes and analytics.',
      requirements: 'TypeScript, PostgreSQL, React.',
      benefits: 'Remote-first, ESOP',
      apply_url: 'https://acmelabs.com/careers/e2e-test',
      source_name: 'Acme Official Careers',
      source_url: 'https://acmelabs.com/careers',
      is_third_party: false,
      is_verified: true,
      image_url: uploadData.url,
      status: 'Live',
      deadline: futureDeadline,
    }),
  });
  assert.strictEqual(createRes.status, 201, 'POST /api/jobs should return 201');
  const created = (await createRes.json()).job;
  assert(created.id, 'Created job must have an ID');
  assert.strictEqual(created.image_url, uploadData.url, 'Created job must persist image_url');
  assert.strictEqual(created.is_verified, true, 'Created job must persist is_verified');
  assert.strictEqual(created.salary_verified, true, 'Created job must persist salary_verified');
  assert.strictEqual(created.source_name, 'Acme Official Careers');

  // 6b. Duplicate job detection (409 on exact duplicate without override)
  const dupCheckRes = await fetch(
    `${API_BASE}/api/jobs/check-duplicate?title=${encodeURIComponent(
      'Staff Platform Engineer (E2E)'
    )}&company_name=${encodeURIComponent('Acme Labs')}&location=Remote`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  assert.strictEqual(dupCheckRes.status, 200);
  const dupCheckData = await dupCheckRes.json();
  assert.strictEqual(dupCheckData.hasDuplicates, true, 'check-duplicate should detect matching active job');

  const dupPostRes = await fetch(`${API_BASE}/api/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Staff Platform Engineer (E2E)',
      company_name: 'Acme Labs',
      location: 'Remote',
      description: 'Duplicate job submission test.',
      apply_url: 'https://acmelabs.com/careers/e2e-test',
      status: 'Live',
    }),
  });
  assert.strictEqual(dupPostRes.status, 409, 'Duplicate active job submission should return 409');

  const updateRes = await fetch(`${API_BASE}/api/jobs/${created.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title: 'Principal Platform Engineer (E2E)' }),
  });
  assert.strictEqual(updateRes.status, 200);
  const updated = (await updateRes.json()).job;
  assert.strictEqual(updated.title, 'Principal Platform Engineer (E2E)');

  // Record view
  const detailRes = await fetch(`${API_BASE}/api/jobs/${created.id}?source=Search`);
  assert.strictEqual(detailRes.status, 200);
  const detailData = await detailRes.json();
  assert.strictEqual(detailData.job.views_count, 1, 'View count should increment to 1');
  assert.strictEqual(detailData.job.image_url, uploadData.url, 'Job detail must return image_url');

  // Record apply click
  const clickRes = await fetch(`${API_BASE}/api/jobs/${created.id}/click`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: 'Search' }),
  });
  assert.strictEqual(clickRes.status, 200);
  const clickData = await clickRes.json();
  assert.strictEqual(clickData.apply_clicks, 1, 'Apply clicks should increment to 1');

  // Verify Analytics reflects live DB state
  const analyticsRes = await fetch(`${API_BASE}/api/analytics?range=7d`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(analyticsRes.status, 200);
  const analyticsData = await analyticsRes.json();
  assert(analyticsData.kpis.liveJobs >= 2);
  assert(analyticsData.kpis.viewsThisWeek >= 1);
  assert(analyticsData.dailyViews.length === 7);

  // Verify RSS feed includes the live created job
  const rssRes = await fetch(`${API_BASE}/jobs.rss`);
  assert.strictEqual(rssRes.status, 200);
  const rssXml = await rssRes.text();
  assert(rssXml.includes('<rss version="2.0">'), 'Should return valid RSS 2.0 XML');
  assert(
    rssXml.includes('Principal Platform Engineer (E2E)'),
    'Live created job should appear in /jobs.rss'
  );
  console.log('✓ 6. Validation + Duplicate detection + CRUD + View/Click + /api/analytics + /jobs.rss verified');

  // 7. Expiration handling + Suspicious Job Reporting & Moderation
  const expiredCreateRes = await fetch(`${API_BASE}/api/jobs`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: 'Expired Role Test (E2E)',
      company_name: 'Northwind',
      location: 'Remote',
      description: 'Expired deadline visibility test role.',
      apply_url: 'https://northwind.com/careers/expired-e2e',
      source_name: 'External Job Portal',
      is_third_party: true,
      status: 'Live',
      deadline: yesterdayDeadline,
    }),
  });
  assert.strictEqual(expiredCreateRes.status, 201, 'Expired test job creation should succeed');
  const expiredJob = (await expiredCreateRes.json()).job;
  assert.strictEqual(expiredJob.is_expired, true, 'Past deadline job should report is_expired=true');

  // Confirm expired job does NOT show in public GET /api/jobs or /jobs.rss
  const pubAfterExpRes = await fetch(`${API_BASE}/api/jobs?q=${encodeURIComponent('Expired Role Test (E2E)')}`);
  const pubAfterExpData = await pubAfterExpRes.json();
  assert.strictEqual(pubAfterExpData.jobs.length, 0, 'Expired job must be excluded from public /api/jobs');

  const rssAfterExpRes = await fetch(`${API_BASE}/jobs.rss`);
  const rssAfterExpXml = await rssAfterExpRes.text();
  assert(!rssAfterExpXml.includes('Expired Role Test (E2E)'), 'Expired job must be excluded from /jobs.rss');

  // Public detail view shows expired banner status, and click tracking returns 409
  const expClickRes = await fetch(`${API_BASE}/api/jobs/${expiredJob.id}/click`, { method: 'POST' });
  assert.strictEqual(expClickRes.status, 409, 'Apply click on expired job must be rejected with 409');

  const expireSweepRes = await fetch(`${API_BASE}/api/jobs/expire-overdue`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(expireSweepRes.status, 200);
  const expireSweepData = await expireSweepRes.json();
  assert(expireSweepData.closedCount >= 1, 'expire-overdue should close past-deadline Live job');

  // Suspicious job report -> Admin moderation resolve & close job
  const reportRes = await fetch(`${API_BASE}/api/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      job_id: created.id,
      job_ref: `Principal Platform Engineer (E2E) (#${created.id})`,
      reason: 'Broken or misleading application link / phishing site',
      details: 'Automated E2E moderation test report.',
      reporter_email: 'reporter.e2e@example.com',
    }),
  });
  assert.strictEqual(reportRes.status, 201, 'POST /api/reports should create report');
  const createdReport = (await reportRes.json()).report;

  const listReportsRes = await fetch(`${API_BASE}/api/reports?status=Open`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(listReportsRes.status, 200);
  const reportsList = (await listReportsRes.json()).reports;
  assert(reportsList.some((r) => r.id === createdReport.id), 'Open report must appear in admin queue');

  const modRes = await fetch(`${API_BASE}/api/reports/${createdReport.id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      status: 'Resolved',
      admin_notes: 'Closed via E2E verification.',
      close_job: true,
    }),
  });
  assert.strictEqual(modRes.status, 200);
  const modData = await modRes.json();
  assert.strictEqual(modData.report.status, 'Resolved');
  assert.strictEqual(modData.closedJobId, created.id);
  console.log('✓ 7. Expiration handling + Report suspicious job & Admin moderation verified');

  // Cleanup created E2E jobs
  for (const jid of [created.id, expiredJob.id]) {
    const delRes = await fetch(`${API_BASE}/api/jobs/${jid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.strictEqual(delRes.status, 200);
  }

  // 8. Companies, Settings, CSV Export, Alerts
  const compRes = await fetch(`${API_BASE}/api/companies`);
  assert.strictEqual(compRes.status, 200);
  const compData = await compRes.json();
  assert(compData.companies.length >= 6, 'Should have 6 seeded companies');

  const csvRes = await fetch(`${API_BASE}/api/jobs/export/csv`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert(csvText.includes('Senior Frontend Engineer'));
  assert(csvText.includes('Last Verified At'), 'CSV export should include new verification columns');

  const alertRes = await fetch(`${API_BASE}/api/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'seeker.e2e@example.com',
      query: 'React',
      filters: { work_mode: ['Remote'] },
    }),
  });
  assert.strictEqual(
    alertRes.status,
    404,
    'Discontinued POST /api/alerts must not accept new email alert subscriptions'
  );
  console.log('✓ 8. Companies, CSV export, and discontinued /api/alerts rejection verified');

  // 9. SEO & Crawlability: dynamic sitemap.xml, robots.txt, and X-Robots-Tag
  const sitemapRes = await fetch(`${FRONTEND_BASE}/sitemap.xml`);
  assert.strictEqual(sitemapRes.status, 200, 'GET /sitemap.xml should return 200 via proxy');
  const sitemapXml = await sitemapRes.text();
  assert(sitemapXml.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), 'Valid XML sitemap root');
  assert(sitemapXml.includes('/companies</loc>'), 'Sitemap should include /companies');
  assert(sitemapXml.includes('/about</loc>'), 'Sitemap should include /about');
  assert(sitemapXml.includes('/jobs/1</loc>'), 'Sitemap should include active Live job /jobs/1');
  assert(!sitemapXml.includes('/jobs/5</loc>'), 'Sitemap must NOT include Closed job /jobs/5');
  assert(!sitemapXml.includes('/admin'), 'Sitemap must NOT include /admin routes');

  const feRobotsRes = await fetch(`${FRONTEND_BASE}/robots.txt`);
  assert.strictEqual(feRobotsRes.status, 200, 'Frontend /robots.txt should return 200');
  const feRobotsTxt = await feRobotsRes.text();
  assert(feRobotsTxt.includes('Mediapartners-Google'), 'Frontend robots.txt should allow AdSense crawler');
  assert(feRobotsTxt.includes('Disallow: /admin'), 'Frontend robots.txt should disallow /admin');

  // Unconfigured ads.txt must return 404 rather than serving an invented publisher ID
  const adsTxtRes = await fetch(`${API_BASE}/ads.txt`);
  assert.strictEqual(adsTxtRes.status, 404, 'GET /ads.txt must return 404 while ADSENSE_PUBLISHER_ID is unset');

  const beRobotsRes = await fetch(`${API_BASE}/robots.txt`);
  assert.strictEqual(beRobotsRes.status, 200, 'Backend /robots.txt should return 200');
  const beRobotsTxt = await beRobotsRes.text();
  assert(beRobotsTxt.includes('/sitemap.xml'), 'Backend robots.txt should point to /sitemap.xml');

  const privateApiRes = await fetch(`${API_BASE}/api/analytics`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(
    privateApiRes.headers.get('x-robots-tag'),
    'noindex, nofollow',
    'Private API endpoints must send X-Robots-Tag: noindex, nofollow'
  );
  console.log('✓ 9. Dynamic sitemap.xml, crawler robots.txt, and X-Robots-Tag verified');

  // 10. Security verification: Headers, Auth/RBAC, Upload magic bytes/SVG block, SQLi & PII stripping
  assert.strictEqual(healthRes.headers.get('x-content-type-options'), 'nosniff');
  assert.strictEqual(healthRes.headers.get('x-frame-options'), 'DENY');
  assert.strictEqual(healthRes.headers.get('x-powered-by'), null, 'X-Powered-By must be disabled');

  // Public job endpoints must never leak admin verified_by email
  assert.strictEqual(publicJobsData.jobs[0].verified_by, undefined, 'Public /api/jobs must strip verified_by');
  const pubJob1Res = await fetch(`${API_BASE}/api/jobs/1?preview=1`);
  const pubJob1Data = await pubJob1Res.json();
  assert.strictEqual(pubJob1Data.job.verified_by, undefined, 'Public /api/jobs/:id must strip verified_by');

  // Unauthenticated access to protected routes must return 401
  const unauthRes = await fetch(`${API_BASE}/api/analytics`);
  assert.strictEqual(unauthRes.status, 401);
  const badJwtRes = await fetch(`${API_BASE}/api/jobs?status=All`, {
    headers: { Authorization: 'Bearer invalid.jwt.token' },
  });
  // optionalAuth ignores bad token and restricts to public Live listings; requireAuth rejects with 401
  assert.strictEqual(badJwtRes.status, 200);
  const badJwtJobs = (await badJwtRes.json()).jobs;
  assert(badJwtJobs.every((j) => j.status === 'Live'), 'Invalid JWT must not expose Draft/Closed jobs');
  const badJwtAdminRes = await fetch(`${API_BASE}/api/reports`, {
    headers: { Authorization: 'Bearer invalid.jwt.token' },
  });
  assert.strictEqual(badJwtAdminRes.status, 401);

  // Editor RBAC enforcement: Editor cannot list or create admin users (403)
  const edLoginRes = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'editor@company.com', password: 'Editor@123' }),
  });
  assert.strictEqual(edLoginRes.status, 200);
  const edToken = (await edLoginRes.json()).token;
  const edUsersRes = await fetch(`${API_BASE}/api/users`, {
    headers: { Authorization: `Bearer ${edToken}` },
  });
  assert.strictEqual(edUsersRes.status, 403, 'Editor must receive 403 on GET /api/users');

  // SVG XSS upload & spoofed MIME rejection
  const svgForm = new FormData();
  svgForm.append('file', new Blob(['<svg><script>alert(1)</script></svg>'], { type: 'image/svg+xml' }), 'xss.svg');
  const svgUploadRes = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: svgForm,
  });
  assert.strictEqual(svgUploadRes.status, 400, 'SVG uploads must be blocked with 400');

  const spoofForm = new FormData();
  spoofForm.append('file', new Blob(['NOT_A_REAL_PNG_FILE'], { type: 'image/png' }), 'fake.png');
  const spoofUploadRes = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: spoofForm,
  });
  assert.strictEqual(spoofUploadRes.status, 400, 'Spoofed MIME without PNG magic bytes must return 400');

  // Parameterized SQLi resilience & invalid param check
  const sqliRes = await fetch(`${API_BASE}/api/jobs?q=${encodeURIComponent("' OR 1=1 --")}`);
  assert.strictEqual(sqliRes.status, 200);
  const badCompFilterRes = await fetch(`${API_BASE}/api/jobs?company_id=1;DROP TABLE jobs`);
  assert.strictEqual(badCompFilterRes.status, 400);
  console.log('✓ 10. Security headers, auth/RBAC, SVG/magic-byte upload blocking, PII stripping & SQLi checks verified');

  console.log('\nALL END-TO-END TESTS PASSED!\n');
}

runTests().catch((err) => {
  console.error('\nE2E TEST FAILED:', err);
  process.exit(1);
});
