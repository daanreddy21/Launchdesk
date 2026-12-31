const express = require('express');
const pool = require('../db/pool');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const {
  normalizeBannerTemplate,
  normalizeBannerColor,
  generateAndStoreJobBanner,
} = require('../services/bannerService');
const { resolveAndStoreCompanyLogo } = require('../services/companyLogoService');

async function syncCompanyLogoAndBanner({
  jobRow,
  companyId,
  fallbackCompanyName,
  applyUrl,
  bannerTemplate,
  bannerColor,
  shouldGenerateBanner,
}) {
  const compRes = await pool.query('SELECT id, name, website, logo_url FROM companies WHERE id = $1', [companyId]);
  const comp = compRes.rows[0] || { id: companyId, name: fallbackCompanyName || 'Company', website: '', logo_url: '' };
  let logoUrl = String(comp.logo_url || '').trim();

  if (!logoUrl && (comp.website || applyUrl)) {
    const autoLogo = await resolveAndStoreCompanyLogo({
      website: comp.website,
      applyUrl,
      companyName: comp.name,
    });
    if (autoLogo) {
      logoUrl = autoLogo;
      await pool.query('UPDATE companies SET logo_url = $1 WHERE id = $2', [logoUrl, companyId]);
    }
  }

  if (shouldGenerateBanner) {
    const banner = await generateAndStoreJobBanner({
      title: jobRow.title,
      companyName: comp.name,
      companyLogoUrl: logoUrl,
      experienceLevel: jobRow.experience_level,
      location: jobRow.location,
      jobType: jobRow.job_type,
      template: bannerTemplate,
      color: bannerColor,
    });
    await pool.query('UPDATE jobs SET image_url = $1, banner_custom = false WHERE id = $2', [
      banner.url,
      jobRow.id,
    ]);
  }
}

const router = express.Router();

const ALLOWED_SOURCES = new Set(['Search', 'Direct', 'Social', 'RSS']);
const ALLOWED_STATUSES = new Set(['Live', 'Draft', 'Closed']);

function parseListParam(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  return String(val)
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/"/g, '""');
  return `"${str}"`;
}

function validateUrlField(raw, label, { allowMailto = false, allowRelative = false } = {}) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    const okProtocol =
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      (allowMailto && parsed.protocol === 'mailto:');
    if (!okProtocol) {
      return `${label} must start with https:// or http://${allowMailto ? ' or mailto:' : ''}`;
    }
    if (parsed.protocol === 'mailto:') {
      if (!parsed.pathname || !parsed.pathname.includes('@')) {
        return `${label} must contain a valid email address`;
      }
      return null;
    }
    if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
      return `${label} must be a complete valid URL (e.g. https://company.com/careers)`;
    }
    return null;
  } catch {
    return `${label} must be a valid URL`;
  }
}

function validateJobPayload(body, { isUpdate = false, existing = null } = {}) {
  const title = body.title !== undefined ? String(body.title).trim() : existing?.title || '';
  const location = body.location !== undefined ? String(body.location).trim() : existing?.location || '';
  const description = body.description !== undefined ? String(body.description).trim() : existing?.description || '';
  const applyUrl = body.apply_url !== undefined ? String(body.apply_url).trim() : existing?.apply_url || '';
  const sourceUrl = body.source_url !== undefined ? String(body.source_url).trim() : existing?.source_url || '';
  const sourceName = body.source_name !== undefined ? String(body.source_name).trim() : existing?.source_name || '';
  const isThirdParty =
    body.is_third_party !== undefined ? Boolean(body.is_third_party) : Boolean(existing?.is_third_party);
  const status = body.status !== undefined ? String(body.status).trim() : existing?.status || 'Draft';

  if (!ALLOWED_STATUSES.has(status)) {
    return 'Status must be Live, Draft, or Closed';
  }
  if (!title || title.length < 2) {
    return 'Job title is required (at least 2 characters)';
  }
  if (!isUpdate && !body.company_id && !String(body.company_name || '').trim()) {
    return 'Company name or existing company is required';
  }

  const salaryMin = body.salary_min !== undefined ? parseInt(body.salary_min, 10) || 0 : existing?.salary_min || 0;
  const salaryMax = body.salary_max !== undefined ? parseInt(body.salary_max, 10) || 0 : existing?.salary_max || 0;
  if (salaryMin < 0 || salaryMax < 0) {
    return 'Salary values cannot be negative';
  }
  if (salaryMin > 0 && salaryMax > 0 && salaryMax < salaryMin) {
    return 'Maximum salary cannot be lower than minimum salary';
  }

  if (body.deadline) {
    const parsedDate = Date.parse(String(body.deadline));
    if (Number.isNaN(parsedDate)) {
      return 'Deadline must be a valid date (YYYY-MM-DD)';
    }
  }

  const urlChecks = [
    validateUrlField(applyUrl, 'Official application URL', { allowMailto: true }),
    validateUrlField(sourceUrl, 'Source URL'),
    validateUrlField(body.company_website, 'Company website'),
    validateUrlField(body.image_url, 'Job cover image URL', { allowRelative: true }),
    validateUrlField(body.company_logo_url, 'Company logo URL', { allowRelative: true }),
  ];
  const firstUrlError = urlChecks.find(Boolean);
  if (firstUrlError) return firstUrlError;

  if (status === 'Live') {
    if (!location) {
      return 'Location is required before publishing a Live job';
    }
    if (!description || description.length < 10) {
      return 'Job description (at least 10 characters) is required before publishing';
    }
    if (!applyUrl) {
      return 'Official application URL (or mailto:) is required before publishing';
    }
    if (isThirdParty && !sourceName && !sourceUrl) {
      return 'Third-party listings require a Source name or Source URL';
    }
  }

  return null;
}

async function findDuplicateJobs(client, { title, companyId, location, applyUrl, excludeId = null }) {
  const cleanTitle = String(title || '').trim();
  const cleanLoc = String(location || '').trim();
  const cleanApplyUrl = String(applyUrl || '').trim();

  if (!cleanTitle && !cleanApplyUrl) return [];

  const clauses = [];
  const params = [];
  let idx = 1;

  if (cleanTitle && companyId) {
    if (cleanLoc) {
      clauses.push(
        `(LOWER(TRIM(j.title)) = LOWER($${idx}) AND j.company_id = $${idx + 1} AND LOWER(TRIM(j.location)) = LOWER($${idx + 2}))`
      );
      params.push(cleanTitle, companyId, cleanLoc);
      idx += 3;
    } else {
      clauses.push(`(LOWER(TRIM(j.title)) = LOWER($${idx}) AND j.company_id = $${idx + 1})`);
      params.push(cleanTitle, companyId);
      idx += 2;
    }
  }

  if (cleanApplyUrl) {
    clauses.push(`(NULLIF(LOWER(TRIM(j.apply_url)), '') IS NOT NULL AND LOWER(TRIM(j.apply_url)) = LOWER($${idx}))`);
    params.push(cleanApplyUrl);
    idx += 1;
  }

  if (clauses.length === 0) return [];

  let excludeSql = '';
  if (excludeId) {
    excludeSql = `AND j.id != $${idx}`;
    params.push(Number(excludeId));
    idx += 1;
  }

  const { rows } = await client.query(
    `SELECT j.id, j.title, j.location, j.status, j.apply_url, j.created_at, c.name AS company_name
     FROM jobs j
     JOIN companies c ON c.id = j.company_id
     WHERE j.status != 'Closed'
       ${excludeSql}
       AND (${clauses.join(' OR ')})
     ORDER BY j.created_at DESC
     LIMIT 5`,
    params
  );

  return rows;
}

// Helper to resolve or create company when posting/editing a job
async function resolveCompanyId(client, body) {
  if (body.company_id) {
    const existing = await client.query('SELECT id FROM companies WHERE id = $1', [Number(body.company_id)]);
    if (existing.rows.length > 0) {
      // Update logo/website if provided explicitly
      if (body.company_logo_url || body.company_website) {
        await client.query(
          `UPDATE companies
           SET logo_url = COALESCE(NULLIF($2, ''), logo_url),
               website = COALESCE(NULLIF($3, ''), website)
           WHERE id = $1`,
          [existing.rows[0].id, body.company_logo_url || '', body.company_website || '']
        );
      }
      return existing.rows[0].id;
    }
  }

  const companyName = String(body.company_name || '').trim();
  if (!companyName) {
    return null;
  }

  const byName = await client.query('SELECT id FROM companies WHERE LOWER(name) = LOWER($1)', [companyName]);
  if (byName.rows.length > 0) {
    const cid = byName.rows[0].id;
    if (body.company_logo_url || body.company_website) {
      await client.query(
        `UPDATE companies
         SET logo_url = COALESCE(NULLIF($2, ''), logo_url),
             website = COALESCE(NULLIF($3, ''), website)
         WHERE id = $1`,
        [cid, body.company_logo_url || '', body.company_website || '']
      );
    }
    return cid;
  }

  const inserted = await client.query(
    `INSERT INTO companies (name, website, logo_url, location)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [
      companyName,
      String(body.company_website || '').trim(),
      String(body.company_logo_url || '').trim(),
      String(body.location || '').trim(),
    ]
  );
  return inserted.rows[0].id;
}

// GET /api/jobs (Public + Admin filtered listings)
router.get('/jobs', optionalAuth, async (req, res) => {
  try {
    const {
      q,
      search,
      location,
      job_type,
      work_mode,
      experience,
      experience_level,
      posted,
      category,
      company_id,
      status,
      verified,
      sort = 'newest',
      page = '1',
      limit = '20',
    } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    // Status handling: public users only see non-expired 'Live'; admins can filter 'All', 'Live', 'Draft', 'Closed', 'Expired'
    const requestedStatus = status ? String(status).trim() : 'Live';
    if (!req.user) {
      conditions.push(`j.status = 'Live'`);
      conditions.push(`(j.deadline IS NULL OR j.deadline >= CURRENT_DATE)`);
    } else if (requestedStatus === 'Expired') {
      conditions.push(`(j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE)`);
    } else if (requestedStatus && requestedStatus !== 'All') {
      conditions.push(`j.status = $${idx++}`);
      params.push(requestedStatus);
    }

    if (req.user && verified === 'true') {
      conditions.push(`j.is_verified = true`);
    } else if (req.user && verified === 'false') {
      conditions.push(`j.is_verified = false`);
    }

    const searchText = String(q || search || '').trim();
    if (searchText) {
      conditions.push(
        `(j.title ILIKE $${idx} OR c.name ILIKE $${idx} OR j.description ILIKE $${idx} OR j.requirements ILIKE $${idx} OR j.skills::text ILIKE $${idx})`
      );
      params.push(`%${searchText}%`);
      idx++;
    }

    const locText = String(location || '').trim();
    if (locText) {
      if (locText.toLowerCase() === 'remote') {
        conditions.push(`(j.location ILIKE $${idx} OR j.work_mode = 'Remote')`);
      } else {
        conditions.push(`j.location ILIKE $${idx}`);
      }
      params.push(`%${locText}%`);
      idx++;
    }

    const jobTypes = parseListParam(job_type);
    if (jobTypes.length > 0) {
      conditions.push(`j.job_type = ANY($${idx++}::text[])`);
      params.push(jobTypes);
    }

    const workModes = parseListParam(work_mode);
    if (workModes.length > 0) {
      conditions.push(`j.work_mode = ANY($${idx++}::text[])`);
      params.push(workModes);
    }

    const expLevels = parseListParam(experience || experience_level);
    if (expLevels.length > 0) {
      conditions.push(`j.experience_level = ANY($${idx++}::text[])`);
      params.push(expLevels);
    }

    const categories = parseListParam(category);
    if (categories.length > 0 && !categories.includes('All')) {
      conditions.push(`j.category = ANY($${idx++}::text[])`);
      params.push(categories);
    }

    if (company_id) {
      const parsedCid = Number(company_id);
      if (!Number.isInteger(parsedCid) || parsedCid <= 0) {
        return res.status(400).json({ error: 'Invalid company_id filter' });
      }
      conditions.push(`j.company_id = $${idx++}`);
      params.push(parsedCid);
    }

    if (posted) {
      const p = String(posted).toLowerCase();
      if (p === '24h' || p === '24 hours') {
        conditions.push(`j.created_at >= NOW() - INTERVAL '24 hours'`);
      } else if (p === '7d' || p === '7 days') {
        conditions.push(`j.created_at >= NOW() - INTERVAL '7 days'`);
      } else if (p === '30d' || p === '30 days') {
        conditions.push(`j.created_at >= NOW() - INTERVAL '30 days'`);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderClause = 'ORDER BY j.created_at DESC, j.id DESC';
    if (sort === 'salary_desc' || sort === 'salary') {
      orderClause = 'ORDER BY j.salary_max DESC, j.created_at DESC';
    } else if (sort === 'deadline') {
      orderClause = 'ORDER BY j.deadline ASC NULLS LAST, j.created_at DESC';
    } else if (sort === 'views') {
      orderClause = 'ORDER BY j.views_count DESC, j.created_at DESC';
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const offset = (pageNum - 1) * limitNum;

    const countQuery = `
      SELECT COUNT(*)::int AS total
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      ${whereClause}
    `;
    const dataQuery = `
      SELECT
        j.*,
        (j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE) AS is_expired,
        c.name AS company_name,
        c.website AS company_website,
        c.logo_url AS company_logo_url,
        c.location AS company_location
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      ${whereClause}
      ${orderClause}
      LIMIT $${idx++} OFFSET $${idx++}
    `;

    const [countRes, dataRes] = await Promise.all([
      pool.query(countQuery, params),
      pool.query(dataQuery, [...params, limitNum, offset]),
    ]);
    const total = countRes.rows[0].total;

    const safeRows = req.user
      ? dataRes.rows
      : dataRes.rows.map(({ verified_by: _vb, ...publicJob }) => publicJob);

    if (!req.user) {
      res.setHeader('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
    }

    return res.json({
      jobs: safeRows,
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (err) {
    console.error('List jobs error:', err);
    return res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// GET /api/jobs/check-duplicate (Admin duplicate detection before posting/saving)
router.get('/jobs/check-duplicate', requireAuth, async (req, res) => {
  try {
    const { title, company_id, company_name, location, apply_url, exclude_id } = req.query;
    let resolvedCompanyId = company_id ? Number(company_id) : null;

    if (!resolvedCompanyId && company_name) {
      const compRes = await pool.query('SELECT id FROM companies WHERE LOWER(name) = LOWER($1)', [
        String(company_name).trim(),
      ]);
      if (compRes.rows.length > 0) {
        resolvedCompanyId = compRes.rows[0].id;
      }
    }

    const duplicates = await findDuplicateJobs(pool, {
      title,
      companyId: resolvedCompanyId,
      location,
      applyUrl: apply_url,
      excludeId: exclude_id,
    });

    return res.json({
      hasDuplicates: duplicates.length > 0,
      duplicates,
    });
  } catch (err) {
    console.error('Duplicate check error:', err);
    return res.status(500).json({ error: 'Failed to check for duplicate jobs' });
  }
});

// POST /api/jobs/expire-overdue (Admin closes Live jobs past their deadline)
router.post('/jobs/expire-overdue', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `UPDATE jobs
       SET status = 'Closed', updated_at = NOW()
       WHERE status = 'Live'
         AND deadline IS NOT NULL
         AND deadline < CURRENT_DATE
       RETURNING id, title`
    );
    return res.json({ closedCount: rows.length, closedJobs: rows });
  } catch (err) {
    console.error('Expire overdue error:', err);
    return res.status(500).json({ error: 'Failed to close expired jobs' });
  }
});

// GET /api/jobs/export/csv (Admin CSV export — must precede /jobs/:id)
router.get('/jobs/export/csv', requireAuth, async (req, res) => {
  try {
    const { status, category, q } = req.query;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (status && status !== 'All') {
      conditions.push(`j.status = $${idx++}`);
      params.push(status);
    }
    if (category && category !== 'All') {
      conditions.push(`j.category = $${idx++}`);
      params.push(category);
    }
    if (q) {
      conditions.push(`(j.title ILIKE $${idx} OR c.name ILIKE $${idx})`);
      params.push(`%${String(q).trim()}%`);
      idx++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT j.id, j.title, c.name AS company_name, j.category, j.work_mode, j.job_type,
              j.experience_level, j.location, j.salary_display, j.salary_verified,
              j.status, j.is_verified, j.openings, j.deadline, j.views_count,
              j.apply_clicks, j.apply_url, j.source_name, j.source_url, j.last_verified_at, j.created_at
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       ${whereClause}
       ORDER BY j.created_at DESC`,
      params
    );

    const headers = [
      'ID',
      'Title',
      'Company',
      'Category',
      'Work Mode',
      'Job Type',
      'Experience',
      'Location',
      'Salary',
      'Salary Verified',
      'Status',
      'Verified',
      'Openings',
      'Deadline',
      'Views',
      'Apply Clicks',
      'Apply URL',
      'Source Name',
      'Source URL',
      'Last Verified At',
      'Created At',
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.id,
          r.title,
          r.company_name,
          r.category,
          r.work_mode,
          r.job_type,
          r.experience_level,
          r.location,
          r.salary_display,
          r.salary_verified ? 'Yes' : 'No',
          r.status,
          r.is_verified ? 'Yes' : 'No',
          r.openings,
          r.deadline ? new Date(r.deadline).toISOString().slice(0, 10) : '',
          r.views_count,
          r.apply_clicks,
          r.apply_url,
          r.source_name,
          r.source_url,
          r.last_verified_at ? new Date(r.last_verified_at).toISOString() : '',
          r.created_at ? new Date(r.created_at).toISOString() : '',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="launchdesk-jobs.csv"');
    return res.send(lines.join('\n'));
  } catch (err) {
    console.error('Export CSV error:', err);
    return res.status(500).json({ error: 'Failed to export jobs CSV' });
  }
});

// POST /api/jobs/bulk-close (Admin bulk action)
router.post('/jobs/bulk-close', requireAuth, async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter(Boolean) : [];
    if (ids.length === 0) {
      return res.status(400).json({ error: 'Provide an array of job IDs to close' });
    }

    const { rows } = await pool.query(
      `UPDATE jobs
       SET status = 'Closed', updated_at = NOW()
       WHERE id = ANY($1::int[])
       RETURNING id, status`,
      [ids]
    );

    return res.json({ updatedCount: rows.length, jobs: rows });
  } catch (err) {
    console.error('Bulk close error:', err);
    return res.status(500).json({ error: 'Failed to close selected jobs' });
  }
});

// GET /api/jobs/:id (Fetches job details, similar jobs, and records view)
router.get('/jobs/:id', optionalAuth, async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const { rows } = await pool.query(
      `SELECT
        j.*,
        (j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE) AS is_expired,
        c.name AS company_name,
        c.website AS company_website,
        c.logo_url AS company_logo_url,
        c.location AS company_location
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       WHERE j.id = $1`,
      [jobId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = rows[0];
    if (job.status === 'Draft' && !req.user) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const isPreview = req.query.preview === '1' || req.query.preview === 'true';
    const rawSource = String(req.query.source || 'Direct');
    const source = ALLOWED_SOURCES.has(rawSource) ? rawSource : 'Direct';

    const similarPromise = pool.query(
      `SELECT
        j.id, j.title, j.category, j.work_mode, j.job_type, j.location, j.salary_display,
        j.salary_verified, j.is_verified, j.is_third_party, j.source_name, j.image_url, j.created_at,
        c.name AS company_name, c.logo_url AS company_logo_url
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       WHERE j.status = 'Live'
         AND (j.deadline IS NULL OR j.deadline >= CURRENT_DATE)
         AND j.id != $1
       ORDER BY (CASE WHEN j.category = $2 THEN 0 ELSE 1 END), j.created_at DESC
       LIMIT 3`,
      [jobId, job.category]
    );

    if (!isPreview) {
      const [similarRes] = await Promise.all([
        similarPromise,
        pool.query('UPDATE jobs SET views_count = views_count + 1 WHERE id = $1', [jobId]),
        pool.query(
          `INSERT INTO job_analytics_events (job_id, event_type, source) VALUES ($1, 'view', $2)`,
          [jobId, source]
        ),
      ]);
      job.views_count += 1;
      const safeJob = req.user ? job : (({ verified_by: _vb, ...pub }) => pub)(job);
      return res.json({ job: safeJob, similarJobs: similarRes.rows });
    }

    const similarRes = await similarPromise;
    const safeJob = req.user ? job : (({ verified_by: _vb, ...pub }) => pub)(job);
    return res.json({ job: safeJob, similarJobs: similarRes.rows });
  } catch (err) {
    console.error('Get job detail error:', err);
    return res.status(500).json({ error: 'Failed to fetch job details' });
  }
});

// POST /api/jobs/:id/click (Increments apply_clicks + analytics event)
router.post('/jobs/:id/click', async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const rawSource = String(req.body?.source || req.query.source || 'Direct');
    const source = ALLOWED_SOURCES.has(rawSource) ? rawSource : 'Direct';

    const { rows } = await pool.query(
      `UPDATE jobs
       SET apply_clicks = apply_clicks + 1
       WHERE id = $1
         AND status = 'Live'
         AND (deadline IS NULL OR deadline >= CURRENT_DATE)
       RETURNING id, apply_clicks, apply_url`,
      [jobId]
    );

    if (rows.length === 0) {
      const check = await pool.query(
        'SELECT id, status, (deadline IS NOT NULL AND deadline < CURRENT_DATE) AS is_expired FROM jobs WHERE id = $1',
        [jobId]
      );
      if (check.rows.length === 0) {
        return res.status(404).json({ error: 'Job not found' });
      }
      return res.status(409).json({ error: 'This job listing is closed or its deadline has passed.' });
    }

    await pool.query(
      `INSERT INTO job_analytics_events (job_id, event_type, source) VALUES ($1, 'apply_click', $2)`,
      [jobId, source]
    );

    return res.json({
      id: rows[0].id,
      apply_clicks: rows[0].apply_clicks,
      apply_url: rows[0].apply_url,
    });
  } catch (err) {
    console.error('Click track error:', err);
    return res.status(500).json({ error: 'Failed to record apply click' });
  }
});

// POST /api/jobs/:id/verify (Admin verification toggle/refresh)
router.post('/jobs/:id/verify', requireAuth, async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const verifyFlag = req.body?.verified === undefined ? true : Boolean(req.body.verified);
    const adminEmail = String(req.user?.email || 'admin');

    const { rows } = await pool.query(
      `UPDATE jobs
       SET is_verified = $1,
           last_verified_at = CASE WHEN $1 THEN NOW() ELSE last_verified_at END,
           verified_by = CASE WHEN $1 THEN $2 ELSE '' END,
           updated_at = NOW()
       WHERE id = $3
       RETURNING id`,
      [verifyFlag, adminEmail, jobId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const joined = await pool.query(
      `SELECT j.*, (j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE) AS is_expired,
              c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo_url
       FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = $1`,
      [jobId]
    );
    return res.json({ job: joined.rows[0] });
  } catch (err) {
    console.error('Verify job error:', err);
    return res.status(500).json({ error: 'Failed to update job verification' });
  }
});

// POST /api/jobs (Admin create job)
router.post('/jobs', requireAuth, async (req, res) => {
  const client = await pool.connect();
  try {
    const body = req.body || {};
    const validationError = validateJobPayload(body, { isUpdate: false });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    await client.query('BEGIN');
    const companyId = await resolveCompanyId(client, body);
    if (!companyId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Valid company_id or company_name is required' });
    }

    const location = String(body.location || '').trim() || (body.work_mode === 'Remote' ? 'Remote' : '');
    const applyUrl = String(body.apply_url || '').trim();

    if (!body.allow_duplicate) {
      const duplicates = await findDuplicateJobs(client, {
        title: body.title,
        companyId,
        location,
        applyUrl,
      });
      if (duplicates.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: 'Potential duplicate job listing detected for this company/title or application URL.',
          duplicates,
        });
      }
    }

    const skillsArr = Array.isArray(body.skills)
      ? body.skills.map((s) => String(s).trim()).filter(Boolean)
      : String(body.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const status = ALLOWED_STATUSES.has(body.status) ? body.status : 'Draft';
    const isVerified = Boolean(body.is_verified);
    const verifiedBy = isVerified ? String(req.user?.email || 'admin') : '';
    const lastVerifiedAt = isVerified ? new Date() : null;
    const bannerTemplate = normalizeBannerTemplate(body.banner_template);
    const bannerColor = normalizeBannerColor(body.banner_color);
    const rawImageUrl = String(body.image_url || '').trim();
    const bannerCustom =
      body.banner_custom !== undefined ? Boolean(body.banner_custom) : Boolean(rawImageUrl);

    const { rows } = await client.query(
      `INSERT INTO jobs (
        company_id, title, category, work_mode, job_type, experience_level,
        location, openings, salary_min, salary_max, salary_display, salary_verified,
        skills, education, description, responsibilities, requirements, benefits,
        eligibility, application_process, apply_url, source_url, source_name,
        is_third_party, editorial_guidance, image_url, banner_template, banner_color,
        banner_custom, status, deadline, is_verified, last_verified_at, verified_by
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12,
        $13::jsonb, $14, $15, $16, $17, $18,
        $19, $20, $21, $22, $23,
        $24, $25, $26, $27, $28,
        $29, $30, $31, $32, $33, $34
      ) RETURNING *`,
      [
        companyId,
        String(body.title).trim(),
        body.category || 'Engineering',
        ['Remote', 'Hybrid', 'On-site'].includes(body.work_mode) ? body.work_mode : 'Remote',
        ['Full-time', 'Part-time', 'Internship', 'Contract'].includes(body.job_type)
          ? body.job_type
          : 'Full-time',
        ['Fresher', '1-3 yrs', '3-6 yrs', '6+ yrs'].includes(body.experience_level)
          ? body.experience_level
          : '1-3 yrs',
        location || 'Remote',
        Math.max(1, parseInt(body.openings, 10) || 1),
        parseInt(body.salary_min, 10) || 0,
        parseInt(body.salary_max, 10) || 0,
        String(body.salary_display || '').trim(),
        Boolean(body.salary_verified),
        JSON.stringify(skillsArr),
        String(body.education || '').trim(),
        String(body.description || '').trim(),
        String(body.responsibilities || '').trim(),
        String(body.requirements || '').trim(),
        String(body.benefits || '').trim(),
        String(body.eligibility || '').trim(),
        String(body.application_process || '').trim(),
        applyUrl,
        String(body.source_url || '').trim(),
        String(body.source_name || '').trim(),
        Boolean(body.is_third_party),
        String(body.editorial_guidance || '').trim(),
        rawImageUrl,
        bannerTemplate,
        bannerColor,
        bannerCustom,
        status,
        body.deadline ? body.deadline : null,
        isVerified,
        lastVerifiedAt,
        verifiedBy,
      ]
    );

    await client.query('COMMIT');

    // Automatically resolve company logo (if missing) & generate 1200x630 banner when publishing
    const shouldGenerateBanner =
      status === 'Live' && !bannerCustom && (!rawImageUrl || body.auto_generate_banner !== false);
    try {
      await syncCompanyLogoAndBanner({
        jobRow: rows[0],
        companyId,
        fallbackCompanyName: body.company_name,
        applyUrl,
        bannerTemplate,
        bannerColor,
        shouldGenerateBanner,
      });
    } catch (bannerErr) {
      console.warn('Auto logo/banner sync skipped on create:', bannerErr.message);
    }

    const joined = await pool.query(
      `SELECT j.*, (j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE) AS is_expired,
              c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo_url
       FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = $1`,
      [rows[0].id]
    );
    return res.status(201).json({ job: joined.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create job error:', err);
    return res.status(500).json({ error: 'Failed to create job' });
  } finally {
    client.release();
  }
});

// PUT /api/jobs/:id (Admin update job)
router.put('/jobs/:id', requireAuth, async (req, res) => {
  const client = await pool.connect();
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const existingRes = await client.query('SELECT * FROM jobs WHERE id = $1', [jobId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    const existing = existingRes.rows[0];
    const body = req.body || {};

    const validationError = validateJobPayload(body, { isUpdate: true, existing });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    await client.query('BEGIN');
    let companyId = existing.company_id;
    if (body.company_id || body.company_name) {
      const resolved = await resolveCompanyId(client, body);
      if (resolved) companyId = resolved;
    }

    const nextTitle = body.title !== undefined ? String(body.title).trim() : existing.title;
    const nextLocation = body.location !== undefined ? String(body.location).trim() : existing.location;
    const nextApplyUrl = body.apply_url !== undefined ? String(body.apply_url).trim() : existing.apply_url;

    if (!body.allow_duplicate && (body.title !== undefined || body.company_id || body.company_name || body.apply_url !== undefined)) {
      const duplicates = await findDuplicateJobs(client, {
        title: nextTitle,
        companyId,
        location: nextLocation,
        applyUrl: nextApplyUrl,
        excludeId: jobId,
      });
      if (duplicates.length > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: 'Another active job listing already has this title/company or application URL.',
          duplicates,
        });
      }
    }

    let skillsArr = existing.skills;
    if (body.skills !== undefined) {
      skillsArr = Array.isArray(body.skills)
        ? body.skills.map((s) => String(s).trim()).filter(Boolean)
        : String(body.skills || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
    }

    const nextVerified = body.is_verified !== undefined ? Boolean(body.is_verified) : Boolean(existing.is_verified);
    let nextVerifiedAt = existing.last_verified_at;
    let nextVerifiedBy = existing.verified_by || '';
    if (nextVerified && (!existing.is_verified || body.mark_verified)) {
      nextVerifiedAt = new Date();
      nextVerifiedBy = String(req.user?.email || 'admin');
    } else if (!nextVerified) {
      nextVerifiedBy = '';
    }

    const nextStatus = ALLOWED_STATUSES.has(body.status) ? body.status : existing.status;
    const nextTemplate =
      body.banner_template !== undefined
        ? normalizeBannerTemplate(body.banner_template)
        : normalizeBannerTemplate(existing.banner_template);
    const nextColor =
      body.banner_color !== undefined
        ? normalizeBannerColor(body.banner_color)
        : normalizeBannerColor(existing.banner_color);
    const nextImageUrl =
      body.image_url !== undefined ? String(body.image_url).trim() : (existing.image_url || '');
    const nextBannerCustom =
      body.banner_custom !== undefined
        ? Boolean(body.banner_custom)
        : body.image_url !== undefined && nextImageUrl !== (existing.image_url || '')
          ? Boolean(nextImageUrl)
          : Boolean(existing.banner_custom);
    const nextExp = ['Fresher', '1-3 yrs', '3-6 yrs', '6+ yrs'].includes(body.experience_level)
      ? body.experience_level
      : existing.experience_level;
    const nextJobType = ['Full-time', 'Part-time', 'Internship', 'Contract'].includes(body.job_type)
      ? body.job_type
      : existing.job_type;

    const { rows } = await client.query(
      `UPDATE jobs SET
        company_id = $1,
        title = $2,
        category = $3,
        work_mode = $4,
        job_type = $5,
        experience_level = $6,
        location = $7,
        openings = $8,
        salary_min = $9,
        salary_max = $10,
        salary_display = $11,
        salary_verified = $12,
        skills = $13::jsonb,
        education = $14,
        description = $15,
        responsibilities = $16,
        requirements = $17,
        benefits = $18,
        eligibility = $19,
        application_process = $20,
        apply_url = $21,
        source_url = $22,
        source_name = $23,
        is_third_party = $24,
        editorial_guidance = $25,
        image_url = $26,
        banner_template = $27,
        banner_color = $28,
        banner_custom = $29,
        status = $30,
        deadline = $31,
        is_verified = $32,
        last_verified_at = $33,
        verified_by = $34,
        updated_at = NOW()
       WHERE id = $35
       RETURNING *`,
      [
        companyId,
        nextTitle,
        body.category !== undefined ? body.category : existing.category,
        ['Remote', 'Hybrid', 'On-site'].includes(body.work_mode) ? body.work_mode : existing.work_mode,
        nextJobType,
        nextExp,
        nextLocation,
        body.openings !== undefined ? Math.max(1, parseInt(body.openings, 10) || 1) : existing.openings,
        body.salary_min !== undefined ? parseInt(body.salary_min, 10) || 0 : existing.salary_min,
        body.salary_max !== undefined ? parseInt(body.salary_max, 10) || 0 : existing.salary_max,
        body.salary_display !== undefined ? String(body.salary_display).trim() : existing.salary_display,
        body.salary_verified !== undefined ? Boolean(body.salary_verified) : Boolean(existing.salary_verified),
        JSON.stringify(skillsArr),
        body.education !== undefined ? String(body.education).trim() : existing.education,
        body.description !== undefined ? String(body.description).trim() : existing.description,
        body.responsibilities !== undefined ? String(body.responsibilities).trim() : existing.responsibilities,
        body.requirements !== undefined ? String(body.requirements).trim() : existing.requirements,
        body.benefits !== undefined ? String(body.benefits).trim() : existing.benefits,
        body.eligibility !== undefined ? String(body.eligibility).trim() : (existing.eligibility || ''),
        body.application_process !== undefined
          ? String(body.application_process).trim()
          : (existing.application_process || ''),
        nextApplyUrl,
        body.source_url !== undefined ? String(body.source_url).trim() : (existing.source_url || ''),
        body.source_name !== undefined ? String(body.source_name).trim() : (existing.source_name || ''),
        body.is_third_party !== undefined ? Boolean(body.is_third_party) : Boolean(existing.is_third_party),
        body.editorial_guidance !== undefined
          ? String(body.editorial_guidance).trim()
          : (existing.editorial_guidance || ''),
        nextImageUrl,
        nextTemplate,
        nextColor,
        nextBannerCustom,
        nextStatus,
        body.deadline !== undefined ? (body.deadline || null) : existing.deadline,
        nextVerified,
        nextVerifiedAt,
        nextVerifiedBy,
        jobId,
      ]
    );

    await client.query('COMMIT');

    // Auto-regenerate banner on relevant updates or transitions to Live when using auto-generated banners
    const relevantBannerFieldChanged =
      nextTitle !== existing.title ||
      companyId !== existing.company_id ||
      nextExp !== existing.experience_level ||
      nextLocation !== existing.location ||
      nextJobType !== existing.job_type ||
      nextTemplate !== (existing.banner_template || 'split-indigo') ||
      nextColor !== (existing.banner_color || '#4F46E5') ||
      Boolean(body.company_logo_url) ||
      (nextStatus === 'Live' && existing.status !== 'Live') ||
      Boolean(body.regenerate_banner);

    const shouldRegenerate =
      nextStatus === 'Live' &&
      !nextBannerCustom &&
      body.auto_generate_banner !== false &&
      (relevantBannerFieldChanged || !nextImageUrl);

    try {
      await syncCompanyLogoAndBanner({
        jobRow: rows[0],
        companyId,
        fallbackCompanyName: body.company_name,
        applyUrl: nextApplyUrl,
        bannerTemplate: nextTemplate,
        bannerColor: nextColor,
        shouldGenerateBanner: shouldRegenerate,
      });
    } catch (bannerErr) {
      console.warn('Auto logo/banner regeneration skipped on update:', bannerErr.message);
    }

    const joined = await pool.query(
      `SELECT j.*, (j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE) AS is_expired,
              c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo_url
       FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = $1`,
      [rows[0].id]
    );
    return res.json({ job: joined.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update job error:', err);
    return res.status(500).json({ error: 'Failed to update job' });
  } finally {
    client.release();
  }
});

// DELETE /api/jobs/:id (Admin delete job)
router.delete('/jobs/:id', requireAuth, async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }
    const { rows } = await pool.query('DELETE FROM jobs WHERE id = $1 RETURNING id', [jobId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }
    return res.json({ deleted: true, id: jobId });
  } catch (err) {
    console.error('Delete job error:', err);
    return res.status(500).json({ error: 'Failed to delete job' });
  }
});

module.exports = router;
