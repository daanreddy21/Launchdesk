const express = require('express');
const pool = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const {
  BANNER_WIDTH,
  BANNER_HEIGHT,
  BANNER_TEMPLATES,
  BANNER_COLORS,
  normalizeBannerTemplate,
  normalizeBannerColor,
  generateJobBannerPng,
  generateAndStoreJobBanner,
} = require('../services/bannerService');

const router = express.Router();

// GET /api/banners/meta (Authenticated banner configuration metadata)
router.get('/banners/meta', requireAuth, (_req, res) => {
  return res.json({
    width: BANNER_WIDTH,
    height: BANNER_HEIGHT,
    templates: BANNER_TEMPLATES,
    colors: BANNER_COLORS,
  });
});

// POST /api/banners/generate (Admin-only: generate 1200x630 banner and upload or stream download)
router.post('/banners/generate', requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const companyName = String(body.company_name || body.companyName || '').trim();

    if (title.length < 2 || companyName.length < 1) {
      return res.status(400).json({
        error: 'Both job title (at least 2 characters) and company name are required to generate a banner.',
      });
    }

    const params = {
      title,
      companyName,
      companyLogoUrl: String(body.company_logo_url || body.companyLogoUrl || '').trim(),
      experienceLevel: String(body.experience_level || body.experienceLevel || '1-3 yrs').trim(),
      location: String(body.location || 'Remote').trim(),
      jobType: String(body.job_type || body.jobType || 'Full-time').trim(),
      template: normalizeBannerTemplate(body.banner_template || body.template),
      color: normalizeBannerColor(body.banner_color || body.color),
    };

    const wantsDownload = Boolean(body.download) || req.query.download === '1' || req.query.download === 'true';

    if (wantsDownload) {
      const rendered = await generateJobBannerPng(params);
      const safeFile =
        `${companyName}-${title}`
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 56) || 'launchdesk-job';
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFile}-banner.png"`);
      return res.send(rendered.buffer);
    }

    const stored = await generateAndStoreJobBanner(params);
    return res.status(201).json(stored);
  } catch (err) {
    if (err.status === 503) {
      return res.status(503).json({ error: err.message });
    }
    console.error('Banner generation error:', err);
    return res.status(500).json({ error: 'Failed to generate job banner' });
  }
});

// POST /api/jobs/:id/banner/regenerate (Admin-only: regenerate & persist banner URL for existing job)
router.post('/jobs/:id/banner/regenerate', requireAuth, async (req, res) => {
  try {
    const jobId = Number(req.params.id);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      return res.status(400).json({ error: 'Invalid job ID' });
    }

    const existingRes = await pool.query(
      `SELECT j.*, c.name AS company_name, c.logo_url AS company_logo_url
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       WHERE j.id = $1`,
      [jobId]
    );
    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const existing = existingRes.rows[0];
    const body = req.body || {};
    const template = normalizeBannerTemplate(body.banner_template || existing.banner_template);
    const color = normalizeBannerColor(body.banner_color || existing.banner_color);

    const banner = await generateAndStoreJobBanner({
      title: body.title ? String(body.title).trim() : existing.title,
      companyName: body.company_name ? String(body.company_name).trim() : existing.company_name,
      companyLogoUrl:
        body.company_logo_url !== undefined
          ? String(body.company_logo_url).trim()
          : existing.company_logo_url,
      experienceLevel: body.experience_level || existing.experience_level,
      location: body.location || existing.location,
      jobType: body.job_type || existing.job_type,
      template,
      color,
    });

    await pool.query(
      `UPDATE jobs
       SET image_url = $1,
           banner_template = $2,
           banner_color = $3,
           banner_custom = false,
           updated_at = NOW()
       WHERE id = $4`,
      [banner.url, template, color, jobId]
    );

    const updatedRes = await pool.query(
      `SELECT j.*, (j.deadline IS NOT NULL AND j.deadline < CURRENT_DATE) AS is_expired,
              c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo_url
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       WHERE j.id = $1`,
      [jobId]
    );

    return res.json({ job: updatedRes.rows[0], banner });
  } catch (err) {
    if (err.status === 503) {
      return res.status(503).json({ error: err.message });
    }
    console.error('Regenerate banner error:', err);
    return res.status(500).json({ error: 'Failed to regenerate job banner' });
  }
});

module.exports = router;
