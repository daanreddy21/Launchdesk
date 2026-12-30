const express = require('express');
const pool = require('../db/pool');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_SOURCES = new Set(['Search', 'Direct', 'Social', 'RSS']);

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
      sort = 'newest',
      page = '1',
      limit = '20',
    } = req.query;

    const conditions = [];
    const params = [];
    let idx = 1;

    // Status handling: public users only see 'Live'; authenticated admins can filter 'All', 'Live', 'Draft', 'Closed'
    const requestedStatus = status ? String(status).trim() : 'Live';
    if (!req.user) {
      conditions.push(`j.status = 'Live'`);
    } else if (requestedStatus && requestedStatus !== 'All') {
      conditions.push(`j.status = $${idx++}`);
      params.push(requestedStatus);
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
      conditions.push(`j.company_id = $${idx++}`);
      params.push(Number(company_id));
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

    if (!req.user) {
      res.setHeader('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
    }

    return res.json({
      jobs: dataRes.rows,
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
              j.experience_level, j.location, j.salary_display, j.status, j.openings,
              j.deadline, j.views_count, j.apply_clicks, j.apply_url, j.created_at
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
      'Status',
      'Openings',
      'Deadline',
      'Views',
      'Apply Clicks',
      'Apply URL',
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
          r.status,
          r.openings,
          r.deadline ? new Date(r.deadline).toISOString().slice(0, 10) : '',
          r.views_count,
          r.apply_clicks,
          r.apply_url,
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
    if (job.status !== 'Live' && !req.user) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const isPreview = req.query.preview === '1' || req.query.preview === 'true';
    const rawSource = String(req.query.source || 'Direct');
    const source = ALLOWED_SOURCES.has(rawSource) ? rawSource : 'Direct';

    const similarPromise = pool.query(
      `SELECT
        j.id, j.title, j.category, j.work_mode, j.job_type, j.location, j.salary_display, j.image_url, j.created_at,
        c.name AS company_name, c.logo_url AS company_logo_url
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       WHERE j.status = 'Live' AND j.id != $1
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
      return res.json({ job, similarJobs: similarRes.rows });
    }

    const similarRes = await similarPromise;
    return res.json({ job, similarJobs: similarRes.rows });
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
       RETURNING id, apply_clicks, apply_url`,
      [jobId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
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

// POST /api/jobs (Admin create job)
router.post('/jobs', requireAuth, async (req, res) => {
  const client = await pool.connect();
  try {
    const body = req.body || {};
    if (!body.title || (!body.company_id && !body.company_name)) {
      return res.status(400).json({ error: 'Job title and company are required' });
    }

    await client.query('BEGIN');
    const companyId = await resolveCompanyId(client, body);
    if (!companyId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Valid company_id or company_name is required' });
    }

    const skillsArr = Array.isArray(body.skills)
      ? body.skills.map((s) => String(s).trim()).filter(Boolean)
      : String(body.skills || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

    const status = ['Live', 'Draft', 'Closed'].includes(body.status) ? body.status : 'Draft';

    const { rows } = await client.query(
      `INSERT INTO jobs (
        company_id, title, category, work_mode, job_type, experience_level,
        location, openings, salary_min, salary_max, salary_display, skills,
        education, description, responsibilities, requirements, benefits,
        apply_url, image_url, status, deadline
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10, $11, $12::jsonb,
        $13, $14, $15, $16, $17,
        $18, $19, $20, $21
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
        String(body.location || 'Remote').trim(),
        Math.max(1, parseInt(body.openings, 10) || 1),
        parseInt(body.salary_min, 10) || 0,
        parseInt(body.salary_max, 10) || 0,
        String(body.salary_display || '').trim(),
        JSON.stringify(skillsArr),
        String(body.education || 'Any Graduate').trim(),
        String(body.description || ''),
        String(body.responsibilities || ''),
        String(body.requirements || ''),
        String(body.benefits || ''),
        String(body.apply_url || '').trim(),
        String(body.image_url || '').trim(),
        status,
        body.deadline ? body.deadline : null,
      ]
    );

    const joined = await client.query(
      `SELECT j.*, c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo_url
       FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = $1`,
      [rows[0].id]
    );

    await client.query('COMMIT');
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

    await client.query('BEGIN');
    let companyId = existing.company_id;
    if (body.company_id || body.company_name) {
      const resolved = await resolveCompanyId(client, body);
      if (resolved) companyId = resolved;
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
        skills = $12::jsonb,
        education = $13,
        description = $14,
        responsibilities = $15,
        requirements = $16,
        benefits = $17,
        apply_url = $18,
        image_url = $19,
        status = $20,
        deadline = $21,
        updated_at = NOW()
       WHERE id = $22
       RETURNING *`,
      [
        companyId,
        body.title !== undefined ? String(body.title).trim() : existing.title,
        body.category !== undefined ? body.category : existing.category,
        ['Remote', 'Hybrid', 'On-site'].includes(body.work_mode) ? body.work_mode : existing.work_mode,
        ['Full-time', 'Part-time', 'Internship', 'Contract'].includes(body.job_type)
          ? body.job_type
          : existing.job_type,
        ['Fresher', '1-3 yrs', '3-6 yrs', '6+ yrs'].includes(body.experience_level)
          ? body.experience_level
          : existing.experience_level,
        body.location !== undefined ? String(body.location).trim() : existing.location,
        body.openings !== undefined ? Math.max(1, parseInt(body.openings, 10) || 1) : existing.openings,
        body.salary_min !== undefined ? parseInt(body.salary_min, 10) || 0 : existing.salary_min,
        body.salary_max !== undefined ? parseInt(body.salary_max, 10) || 0 : existing.salary_max,
        body.salary_display !== undefined ? String(body.salary_display).trim() : existing.salary_display,
        JSON.stringify(skillsArr),
        body.education !== undefined ? String(body.education).trim() : existing.education,
        body.description !== undefined ? String(body.description) : existing.description,
        body.responsibilities !== undefined ? String(body.responsibilities) : existing.responsibilities,
        body.requirements !== undefined ? String(body.requirements) : existing.requirements,
        body.benefits !== undefined ? String(body.benefits) : existing.benefits,
        body.apply_url !== undefined ? String(body.apply_url).trim() : existing.apply_url,
        body.image_url !== undefined ? String(body.image_url).trim() : (existing.image_url || ''),
        ['Live', 'Draft', 'Closed'].includes(body.status) ? body.status : existing.status,
        body.deadline !== undefined ? (body.deadline || null) : existing.deadline,
        jobId,
      ]
    );

    const joined = await client.query(
      `SELECT j.*, c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo_url
       FROM jobs j JOIN companies c ON c.id = j.company_id WHERE j.id = $1`,
      [rows[0].id]
    );

    await client.query('COMMIT');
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
