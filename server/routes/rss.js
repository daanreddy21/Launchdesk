const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// GET /jobs.rss
router.get('/jobs.rss', async (req, res) => {
  try {
    const settingsRes = await pool.query('SELECT site_name, tagline, meta_description FROM site_settings WHERE id = 1');
    const settings = settingsRes.rows[0] || {
      site_name: 'Launchdesk',
      tagline: 'Every opening, one desk.',
      meta_description: 'Every opening, one desk. Find it, track it, land it.',
    };

    const frontendBase = (process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');

    const { rows } = await pool.query(`
      SELECT j.id, j.title, j.category, j.work_mode, j.job_type, j.location, j.salary_display,
             j.salary_verified, j.source_name, j.is_third_party,
             j.description, j.created_at, c.name AS company_name
      FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.status = 'Live'
        AND (j.deadline IS NULL OR j.deadline >= CURRENT_DATE)
      ORDER BY j.created_at DESC
      LIMIT 100
    `);

    const itemsXml = rows
      .map((job) => {
        const link = `${frontendBase}/jobs/${job.id}?source=RSS`;
        const salaryPart = job.salary_verified && job.salary_display ? ` · ${job.salary_display}` : '';
        const sourcePart = job.is_third_party && job.source_name ? ` [Source: ${job.source_name}]` : '';
        const summary = `${job.company_name} · ${job.location} (${job.work_mode}) · ${job.job_type}${salaryPart}${sourcePart} — ${job.description}`;
        return `    <item>
      <title>${escapeXml(`${job.title} at ${job.company_name}`)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <category>${escapeXml(job.category)}</category>
      <pubDate>${new Date(job.created_at).toUTCString()}</pubDate>
      <description>${escapeXml(summary)}</description>
    </item>`;
      })
      .join('\n');

    const rssXml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(settings.site_name)} — Open Jobs</title>
    <link>${escapeXml(frontendBase)}</link>
    <description>${escapeXml(settings.meta_description || settings.tagline)}</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

    res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
    return res.send(rssXml);
  } catch (err) {
    console.error('RSS feed error:', err);
    return res.status(500).send('<?xml version="1.0" encoding="UTF-8"?><error>Failed to generate RSS feed</error>');
  }
});

module.exports = router;
