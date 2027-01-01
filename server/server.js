const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const pool = require('./db/pool');
const { securityHeaders, createRateLimiter } = require('./middleware/security');

const authRoutes = require('./routes/auth');
const jobsRoutes = require('./routes/jobs');
const companiesRoutes = require('./routes/companies');
const uploadRoutes = require('./routes/upload');
const analyticsRoutes = require('./routes/analytics');
const settingsRoutes = require('./routes/settings');
const bannersRoutes = require('./routes/banners');
const rssRoutes = require('./routes/rss');
const reportsRoutes = require('./routes/reports');
const seoRoutes = require('./routes/seo');

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(securityHeaders);

const rawOrigins = [process.env.FRONTEND_URL, process.env.PUBLIC_SITE_URL]
  .filter(Boolean)
  .join(',');

const allowedOrigins = (rawOrigins || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      const allowLocalDev =
        !isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin);
      if (allowedOrigins.includes(cleanOrigin) || allowLocalDev) {
        return callback(null, true);
      }
      return callback(new Error('CORS origin not permitted'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check (never expose raw database error messages publicly)
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    return res.json({
      status: 'ok',
      service: 'launchdesk-api',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Health check failed:', err.message);
    return res.status(500).json({
      status: 'error',
      database: 'disconnected',
    });
  }
});

// Rate limiters for sensitive and public submission endpoints
const loginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyPrefix: 'login',
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});
const publicSubmitLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
  keyPrefix: 'public-submit',
  message: 'Too many submissions from this IP. Please try again later.',
});
const clickLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  keyPrefix: 'apply-click',
  message: 'Rate limit exceeded for click tracking.',
});
const apiLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 600,
  keyPrefix: 'api-general',
});

app.use('/api/auth/login', loginLimiter);
app.use(['/api/reports', '/api/alerts'], (req, res, next) =>
  req.method === 'POST' ? publicSubmitLimiter(req, res, next) : next()
);
app.use('/api/jobs/:id/click', clickLimiter);
app.use('/api', apiLimiter);

// Prevent indexing of private/authenticated API routes while keeping public job/company APIs crawlable for rendering
app.use(['/api/auth', '/api/analytics', '/api/reports', '/api/upload', '/api/banners'], (_req, res, next) => {
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// API Routes
app.use('/api', authRoutes);
app.use('/api', jobsRoutes);
app.use('/api', companiesRoutes);
app.use('/api', uploadRoutes);
app.use('/api', bannersRoutes);
app.use('/api', analyticsRoutes);
app.use('/api', settingsRoutes);
app.use('/api', reportsRoutes);

// RSS Feed & SEO endpoints (sitemap.xml, robots.txt)
app.use('/', rssRoutes);
app.use('/', seoRoutes);

// Optional single-server SPA hosting (used when client/dist exists, e.g. full-stack Hostinger Node deploy)
const clientDistDir = path.resolve(__dirname, '../client/dist');
const clientIndexHtml = path.join(clientDistDir, 'index.html');
if (fs.existsSync(clientIndexHtml)) {
  app.use(
    '/assets',
    express.static(path.join(clientDistDir, 'assets'), {
      maxAge: '365d',
      immutable: true,
    })
  );
  app.use(express.static(clientDistDir, { index: false, maxAge: '1h' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    if (req.path.startsWith('/admin')) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    }
    res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    return res.sendFile(clientIndexHtml);
  });
}

// Global error handler (never expose internal stack or database errors in 5xx responses)
app.use((err, _req, res, _next) => {
  if (err && err.name === 'MulterError') {
    return res.status(400).json({ error: err.message });
  }
  if (err && err.message === 'CORS origin not permitted') {
    return res.status(403).json({ error: 'Origin not allowed by CORS policy' });
  }
  if (err && err.status && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({
    error: 'Internal server error',
  });
});

const server = app.listen(PORT, () => {
  console.log(`Launchdesk server listening on port ${PORT}`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(() => {
    pool
      .end()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = app;
