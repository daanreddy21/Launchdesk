const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/settings
router.get('/settings', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM site_settings WHERE id = 1');
    if (rows.length === 0) {
      return res.json({
        settings: {
          id: 1,
          site_name: 'Launchdesk',
          tagline: 'Every opening, one desk.',
          logo_url: '',
          categories: ['Engineering', 'Design', 'Marketing', 'Sales', 'Data'],
          notify_on_expiry: true,
          meta_description: 'Every opening, one desk. Find it, track it, land it.',
          rss_path: '/jobs.rss',
        },
      });
    }
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    return res.json({ settings: rows[0] });
  } catch (err) {
    console.error('Get settings error:', err);
    return res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// PUT /api/settings
router.put('/settings', requireAuth, async (req, res) => {
  try {
    const {
      site_name,
      tagline,
      logo_url,
      categories,
      notify_on_expiry,
      meta_description,
      rss_path,
    } = req.body || {};

    if (logo_url !== undefined && String(logo_url).trim()) {
      const cleanLogo = String(logo_url).trim();
      const okRelative = cleanLogo.startsWith('/') && !cleanLogo.startsWith('//');
      if (!okRelative) {
        try {
          const parsed = new URL(cleanLogo);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return res.status(400).json({ error: 'Site logo URL must use https:// or http://' });
          }
        } catch {
          return res.status(400).json({ error: 'Site logo URL must be a valid URL' });
        }
      }
    }

    const existingRes = await pool.query('SELECT * FROM site_settings WHERE id = 1');
    const existing = existingRes.rows[0] || {
      site_name: 'Launchdesk',
      tagline: 'Every opening, one desk.',
      logo_url: '',
      categories: ['Engineering', 'Design', 'Marketing', 'Sales', 'Data'],
      notify_on_expiry: true,
      meta_description: '',
      rss_path: '/jobs.rss',
    };

    const nextCategories = Array.isArray(categories)
      ? categories.map((c) => String(c).trim()).filter(Boolean)
      : existing.categories;

    const { rows } = await pool.query(
      `INSERT INTO site_settings (id, site_name, tagline, logo_url, categories, notify_on_expiry, meta_description, rss_path)
       VALUES (1, $1, $2, $3, $4::jsonb, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         site_name = EXCLUDED.site_name,
         tagline = EXCLUDED.tagline,
         logo_url = EXCLUDED.logo_url,
         categories = EXCLUDED.categories,
         notify_on_expiry = EXCLUDED.notify_on_expiry,
         meta_description = EXCLUDED.meta_description,
         rss_path = EXCLUDED.rss_path
       RETURNING *`,
      [
        site_name !== undefined ? String(site_name).trim() : existing.site_name,
        tagline !== undefined ? String(tagline).trim() : existing.tagline,
        logo_url !== undefined ? String(logo_url).trim() : existing.logo_url,
        JSON.stringify(nextCategories),
        notify_on_expiry !== undefined ? Boolean(notify_on_expiry) : existing.notify_on_expiry,
        meta_description !== undefined ? String(meta_description).trim() : existing.meta_description,
        rss_path !== undefined ? String(rss_path).trim() : existing.rss_path,
      ]
    );

    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    return res.json({ settings: rows[0] });
  } catch (err) {
    console.error('Update settings error:', err);
    return res.status(500).json({ error: 'Failed to update settings' });
  }
});

// POST /api/alerts (Public job seeker saved search / email alert subscription)
router.post('/alerts', async (req, res) => {
  try {
    const { email, query = '', filters = {} } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    const cleanQuery = String(query || '').trim().slice(0, 200);
    const safeFilters =
      filters && typeof filters === 'object' && !Array.isArray(filters) ? filters : {};
    const filtersJson = JSON.stringify(safeFilters);
    if (filtersJson.length > 2000) {
      return res.status(400).json({ error: 'Filter payload too large' });
    }

    const { rows } = await pool.query(
      `INSERT INTO saved_searches (email, query, filters)
       VALUES ($1, $2, $3::jsonb)
       RETURNING id, query, filters, created_at`,
      [cleanEmail, cleanQuery, filtersJson]
    );

    return res.status(201).json({
      alert: rows[0],
      message: `Job alert saved for ${cleanEmail}`,
    });
  } catch (err) {
    console.error('Create alert error:', err);
    return res.status(500).json({ error: 'Failed to save job alert' });
  }
});

module.exports = router;
