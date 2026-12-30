const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/companies
router.get('/companies', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const params = [];
    let where = '';
    if (q) {
      where = `WHERE c.name ILIKE $1 OR c.website ILIKE $1 OR c.location ILIKE $1`;
      params.push(`%${q}%`);
    }

    const { rows } = await pool.query(
      `SELECT
        c.*,
        COUNT(j.id) FILTER (WHERE j.status = 'Live')::int AS open_jobs_count,
        COUNT(j.id)::int AS total_jobs_count
       FROM companies c
       LEFT JOIN jobs j ON j.company_id = c.id
       ${where}
       GROUP BY c.id
       ORDER BY open_jobs_count DESC, c.name ASC`,
      params
    );

    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    return res.json({ companies: rows });
  } catch (err) {
    console.error('List companies error:', err);
    return res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

// POST /api/companies
router.post('/companies', requireAuth, async (req, res) => {
  try {
    const { name, website = '', logo_url = '', location = '' } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Company name is required' });
    }

    const { rows } = await pool.query(
      `INSERT INTO companies (name, website, logo_url, location)
       VALUES ($1, $2, $3, $4)
       RETURNING *, 0::int AS open_jobs_count, 0::int AS total_jobs_count`,
      [String(name).trim(), String(website).trim(), String(logo_url).trim(), String(location).trim()]
    );

    return res.status(201).json({ company: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A company with this name already exists' });
    }
    console.error('Create company error:', err);
    return res.status(500).json({ error: 'Failed to create company' });
  }
});

// PUT /api/companies/:id
router.put('/companies/:id', requireAuth, async (req, res) => {
  try {
    const companyId = Number(req.params.id);
    const existingRes = await pool.query('SELECT * FROM companies WHERE id = $1', [companyId]);
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const existing = existingRes.rows[0];
    const { name, website, logo_url, location } = req.body || {};

    const { rows } = await pool.query(
      `UPDATE companies
       SET name = $1, website = $2, logo_url = $3, location = $4
       WHERE id = $5
       RETURNING *`,
      [
        name !== undefined ? String(name).trim() : existing.name,
        website !== undefined ? String(website).trim() : existing.website,
        logo_url !== undefined ? String(logo_url).trim() : existing.logo_url,
        location !== undefined ? String(location).trim() : existing.location,
        companyId,
      ]
    );

    return res.json({ company: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'A company with this name already exists' });
    }
    console.error('Update company error:', err);
    return res.status(500).json({ error: 'Failed to update company' });
  }
});

// DELETE /api/companies/:id
router.delete('/companies/:id', requireAuth, async (req, res) => {
  try {
    const companyId = Number(req.params.id);
    const { rows } = await pool.query('DELETE FROM companies WHERE id = $1 RETURNING id', [companyId]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Company not found' });
    }
    return res.json({ deleted: true, id: companyId });
  } catch (err) {
    console.error('Delete company error:', err);
    return res.status(500).json({ error: 'Failed to delete company' });
  }
});

module.exports = router;
