const express = require('express');
const fs = require('fs');
const path = require('path');
const pool = require('../db/pool');

const router = express.Router();
const CLIENT_INDEX_PATH = path.resolve(__dirname, '../../client/dist/index.html');

const STATIC_PUBLIC_PATHS = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/companies', changefreq: 'daily', priority: '0.8' },
  { path: '/about', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact', changefreq: 'monthly', priority: '0.6' },
  { path: '/faq', changefreq: 'monthly', priority: '0.7' },
  { path: '/privacy-policy', changefreq: 'yearly', priority: '0.4' },
  { path: '/terms', changefreq: 'yearly', priority: '0.4' },
  { path: '/disclaimer', changefreq: 'yearly', priority: '0.4' },
  { path: '/cookie-policy', changefreq: 'yearly', priority: '0.4' },
  { path: '/report-job', changefreq: 'monthly', priority: '0.5' },
];

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolvePublicSiteUrl(req) {
  const explicit = String(process.env.PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;

  const frontendCandidates = String(process.env.FRONTEND_URL || '')
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter((u) => u && u !== '*');
  if (frontendCandidates.length > 0) {
    return frontendCandidates[0];
  }

  return `${req.protocol}://${req.get('host')}`.replace(/\/+$/, '');
}

// GET /sitemap.xml (Dynamic XML sitemap of valid public routes & non-expired Live jobs)
router.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = resolvePublicSiteUrl(req);
    const { rows } = await pool.query(`
      SELECT j.id, j.updated_at, j.created_at
      FROM jobs j
      WHERE j.status = 'Live'
        AND (j.deadline IS NULL OR j.deadline >= CURRENT_DATE)
      ORDER BY j.updated_at DESC, j.id DESC
      LIMIT 5000
    `);

    const staticUrlsXml = STATIC_PUBLIC_PATHS.map(
      (entry) => `  <url>
    <loc>${escapeXml(`${baseUrl}${entry.path}`)}</loc>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
    ).join('\n');

    const jobUrlsXml = rows
      .map((job) => {
        const lastModDate = new Date(job.updated_at || job.created_at || Date.now()).toISOString().slice(0, 10);
        return `  <url>
    <loc>${escapeXml(`${baseUrl}/jobs/${job.id}`)}</loc>
    <lastmod>${lastModDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>`;
      })
      .join('\n');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticUrlsXml}${jobUrlsXml ? `\n${jobUrlsXml}` : ''}
</urlset>`;

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(xml);
  } catch (err) {
    console.error('Sitemap generation error:', err);
    return res
      .status(500)
      .setHeader('Content-Type', 'application/xml; charset=utf-8')
      .send('<?xml version="1.0" encoding="UTF-8"?><error>Failed to generate sitemap</error>');
  }
});

// GET /robots.txt (Crawler directives + dynamic Sitemap URL)
router.get('/robots.txt', (req, res) => {
  const baseUrl = resolvePublicSiteUrl(req);
  const lines = [
    'User-agent: Googlebot',
    'Allow: /',
    'Allow: /api/jobs',
    'Allow: /api/companies',
    'Allow: /api/settings',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/auth',
    'Disallow: /api/analytics',
    'Disallow: /api/reports',
    'Disallow: /api/upload',
    '',
    'User-agent: Mediapartners-Google',
    'Allow: /',
    '',
    'User-agent: AdsBot-Google',
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api/auth',
    'Disallow: /api/analytics',
    'Disallow: /api/reports',
    'Disallow: /api/upload',
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ];

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  return res.send(lines.join('\n'));
});

// GET /ads.txt (Serves authorized seller entry only after Google provides real publisher ID)
router.get('/ads.txt', (_req, res) => {
  const customLine = String(process.env.ADSENSE_ADS_TXT_LINE || '').trim();
  if (customLine) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    return res.send(`${customLine}\n`);
  }

  const pubMatch = String(process.env.ADSENSE_PUBLISHER_ID || '')
    .trim()
    .match(/^(?:ca-)?(pub-\d{16})$/);
  if (!pubMatch) {
    return res
      .status(404)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .send('ads.txt is not configured yet (ADSENSE_PUBLISHER_ID is unset).\n');
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  return res.send(`google.com, ${pubMatch[1]}, DIRECT, f08c47fec0942fa0\n`);
});

// GET /share/jobs/:id & /jobs/:id (Server-rendered Open Graph HTML for WhatsApp, LinkedIn, X/Twitter bots)
async function handleJobShareMeta(req, res) {
  try {
    const jobId = Number(req.params.id);
    const isSpaJobRoute = req.path.startsWith('/jobs/') && fs.existsSync(CLIENT_INDEX_PATH);
    if (!Number.isInteger(jobId) || jobId <= 0) {
      if (isSpaJobRoute) {
        return res.status(404).set('X-Robots-Tag', 'noindex, nofollow').sendFile(CLIENT_INDEX_PATH);
      }
      return res.status(404).send('Job not found');
    }

    const { rows } = await pool.query(
      `SELECT j.id, j.title, j.location, j.job_type, j.work_mode, j.experience_level,
              j.description, j.image_url, j.status, c.name AS company_name
       FROM jobs j
       JOIN companies c ON c.id = j.company_id
       WHERE j.id = $1 AND j.status != 'Draft'`,
      [jobId]
    );

    if (rows.length === 0) {
      if (isSpaJobRoute) {
        return res.status(404).set('X-Robots-Tag', 'noindex, nofollow').sendFile(CLIENT_INDEX_PATH);
      }
      return res.status(404).send('Job not found');
    }

    const job = rows[0];
    const baseUrl = resolvePublicSiteUrl(req);
    const jobPageUrl = `${baseUrl}/jobs/${job.id}`;
    const title = `${job.title} at ${job.company_name} (${job.location}) | Launchdesk`;
    const plainDesc = String(job.description || '')
      .replace(/[#*_>`[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 155);
    const description =
      plainDesc || `${job.title} (${job.job_type}, ${job.experience_level}) at ${job.company_name} in ${job.location}.`;
    const imageUrl = String(job.image_url || '').trim();
    const requestOrigin = `${req.protocol}://${req.get('host')}`.replace(/\/+$/, '');
    const shouldRedirect = baseUrl && baseUrl !== requestOrigin;

    const ogTagsBlock = `  <title>${escapeXml(title)}</title>
  <meta name="description" content="${escapeXml(description)}" />
  <link rel="canonical" href="${escapeXml(jobPageUrl)}" />
  <meta property="og:site_name" content="Launchdesk" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeXml(title)}" />
  <meta property="og:description" content="${escapeXml(description)}" />
  <meta property="og:url" content="${escapeXml(jobPageUrl)}" />
${
  imageUrl
    ? `  <meta property="og:image" content="${escapeXml(imageUrl)}" />
  <meta property="og:image:secure_url" content="${escapeXml(imageUrl)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="${escapeXml(`${job.title} at ${job.company_name}`)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:image" content="${escapeXml(imageUrl)}" />`
    : `  <meta name="twitter:card" content="summary" />`
}
  <meta name="twitter:title" content="${escapeXml(title)}" />
  <meta name="twitter:description" content="${escapeXml(description)}" />`;

    // When Express also serves the built SPA (single-host deployment e.g. Hostinger), inject OG tags directly into index.html
    if (req.path.startsWith('/jobs/') && fs.existsSync(CLIENT_INDEX_PATH)) {
      const spaHtml = fs.readFileSync(CLIENT_INDEX_PATH, 'utf8');
      const cleanedHtml = spaHtml
        .replace(/<title>[\s\S]*?<\/title>/i, '')
        .replace(/<meta\s+name=["']description["'][^>]*>/i, '');
      const injectedHtml = cleanedHtml.replace('</head>', `${ogTagsBlock}\n  </head>`);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      return res.send(injectedHtml);
    }

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
${ogTagsBlock}
${shouldRedirect ? `  <meta http-equiv="refresh" content="0;url=${escapeXml(jobPageUrl)}" />` : ''}
</head>
<body>
  <p><a href="${escapeXml(jobPageUrl)}">${escapeXml(title)}</a></p>
</body>
</html>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=120');
    return res.send(html);
  } catch (err) {
    console.error('Share meta error:', err);
    return res.status(500).send('Failed to load job sharing metadata');
  }
}

router.get('/share/jobs/:id', handleJobShareMeta);
router.get('/jobs/:id', handleJobShareMeta);

module.exports = router;
