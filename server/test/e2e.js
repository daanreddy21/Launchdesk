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

  // 4. Public job listings & SQL filters
  const publicJobsRes = await fetch(`${API_BASE}/api/jobs`);
  assert.strictEqual(publicJobsRes.status, 200);
  const publicJobsData = await publicJobsRes.json();
  assert(publicJobsData.jobs.length >= 4, 'Should have seeded Live jobs');
  assert(
    publicJobsData.jobs.every((j) => j.status === 'Live'),
    'Public /api/jobs should only return Live jobs'
  );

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

  // 6. Create job -> Update job -> Record view -> Record apply click -> Verify Analytics & RSS -> Cleanup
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
      skills: ['Node.js', 'PostgreSQL', 'Neon'],
      description: 'E2E automated verification test role.',
      responsibilities: 'Verify live database writes and analytics.',
      requirements: 'TypeScript, PostgreSQL, React.',
      benefits: 'Remote-first, ESOP',
      apply_url: 'https://acmelabs.com/careers/e2e-test',
      image_url: uploadData.url,
      status: 'Live',
      deadline: '2026-12-31',
    }),
  });
  assert.strictEqual(createRes.status, 201, 'POST /api/jobs should return 201');
  const created = (await createRes.json()).job;
  assert(created.id, 'Created job must have an ID');
  assert.strictEqual(created.image_url, uploadData.url, 'Created job must persist image_url');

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
  assert(analyticsData.kpis.liveJobs >= 5);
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
  console.log('✓ 6. CRUD + View/Click tracking + /api/analytics + /jobs.rss verified');

  // Cleanup created E2E job
  const delRes = await fetch(`${API_BASE}/api/jobs/${created.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.strictEqual(delRes.status, 200);

  // 7. Companies, Settings, CSV Export, Alerts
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

  const alertRes = await fetch(`${API_BASE}/api/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'seeker.e2e@example.com',
      query: 'React',
      filters: { work_mode: ['Remote'] },
    }),
  });
  assert.strictEqual(alertRes.status, 201);
  console.log('✓ 7. Companies, CSV export, and Job Alerts verified');

  console.log('\nALL END-TO-END TESTS PASSED!\n');
}

runTests().catch((err) => {
  console.error('\nE2E TEST FAILED:', err);
  process.exit(1);
});
