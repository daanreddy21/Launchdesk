const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_REPORT_STATUSES = new Set(['Open', 'Reviewed', 'Resolved', 'Dismissed']);

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// POST /api/reports (Public suspicious/fake job report submission)
router.post('/reports', async (req, res) => {
  try {
    const body = req.body || {};
    const reason = String(body.reason || '').trim();
    const details = String(body.details || '').trim();
    const reporterEmail = String(body.reporter_email || body.email || '').trim();
    const rawJobRef = String(body.job_ref || body.jobRef || '').trim();
    const parsedJobId = body.job_id ? Number(body.job_id) : null;

    if (!reason || reason.length < 3) {
      return res.status(400).json({ error: 'Please select or enter a reason for reporting this listing.' });
    }
    if (reason.length > 200) {
      return res.status(400).json({ error: 'Reason must be 200 characters or fewer.' });
    }
    if (details.length > 3000) {
      return res.status(400).json({ error: 'Details must be 3,000 characters or fewer.' });
    }
    if (reporterEmail && !isValidEmail(reporterEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address or leave it blank.' });
    }

    let validJobId = null;
    let resolvedJobRef = rawJobRef;

    if (parsedJobId && Number.isInteger(parsedJobId) && parsedJobId > 0) {
      const jobCheck = await pool.query('SELECT id, title FROM jobs WHERE id = $1', [parsedJobId]);
      if (jobCheck.rows.length > 0) {
        validJobId = jobCheck.rows[0].id;
        if (!resolvedJobRef) {
          resolvedJobRef = `Job #${validJobId} — ${jobCheck.rows[0].title}`;
        }
      }
    }

    if (!validJobId && !resolvedJobRef) {
      return res.status(400).json({ error: 'Please provide the job ID, job title, or listing URL.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO job_reports (job_id, job_ref, reason, details, reporter_email)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [validJobId, resolvedJobRef.slice(0, 500), reason, details, reporterEmail.slice(0, 255)]
    );

    return res.status(201).json({ report: rows[0] });
  } catch (err) {
    console.error('Create report error:', err);
    return res.status(500).json({ error: 'Failed to submit report. Please try again.' });
  }
});

// GET /api/reports (Admin moderation queue)
router.get('/reports', requireAuth, async (req, res) => {
  try {
    const requestedStatus = String(req.query.status || 'All').trim();
    const params = [];
    let whereClause = '';

    if (requestedStatus !== 'All' && ALLOWED_REPORT_STATUSES.has(requestedStatus)) {
      whereClause = 'WHERE r.status = $1';
      params.push(requestedStatus);
    }

    const { rows } = await pool.query(
      `SELECT
        r.*,
        j.title AS job_title,
        j.status AS job_status,
        j.apply_url AS job_apply_url,
        c.name AS company_name
       FROM job_reports r
       LEFT JOIN jobs j ON j.id = r.job_id
       LEFT JOIN companies c ON c.id = j.company_id
       ${whereClause}
       ORDER BY (CASE WHEN r.status = 'Open' THEN 0 WHEN r.status = 'Reviewed' THEN 1 ELSE 2 END), r.created_at DESC`,
      params
    );

    return res.json({ reports: rows });
  } catch (err) {
    console.error('List reports error:', err);
    return res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// PUT /api/reports/:id (Admin review/resolve report, optionally close flagged job)
router.put('/reports/:id', requireAuth, async (req, res) => {
  const client = await pool.connect();
  try {
    const reportId = Number(req.params.id);
    if (!Number.isInteger(reportId) || reportId <= 0) {
      return res.status(400).json({ error: 'Invalid report ID' });
    }

    const existingRes = await client.query('SELECT * FROM job_reports WHERE id = $1', [reportId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Report not found' });
    }
    const existing = existingRes.rows[0];
    const body = req.body || {};

    let nextStatus = body.status !== undefined ? String(body.status).trim() : existing.status;
    if (body.close_job && body.status === undefined) {
      nextStatus = 'Resolved';
    }
    if (!ALLOWED_REPORT_STATUSES.has(nextStatus)) {
      return res.status(400).json({ error: 'Invalid report status' });
    }

    const nextNotes = body.admin_notes !== undefined ? String(body.admin_notes).trim() : existing.admin_notes;

    await client.query('BEGIN');

    let closedJobId = null;
    if (body.close_job && existing.job_id) {
      const closedRes = await client.query(
        `UPDATE jobs SET status = 'Closed', updated_at = NOW() WHERE id = $1 RETURNING id`,
        [existing.job_id]
      );
      if (closedRes.rows.length > 0) {
        closedJobId = closedRes.rows[0].id;
      }
    }

    const { rows } = await client.query(
      `UPDATE job_reports
       SET status = $1, admin_notes = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [nextStatus, nextNotes, reportId]
    );

    await client.query('COMMIT');
    return res.json({ report: rows[0], closedJobId });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update report error:', err);
    return res.status(500).json({ error: 'Failed to update report' });
  } finally {
    client.release();
  }
});

module.exports = router;
