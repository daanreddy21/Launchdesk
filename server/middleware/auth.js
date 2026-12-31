const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');

const configuredSecret = String(process.env.JWT_SECRET || '').trim();
if (process.env.NODE_ENV === 'production' && configuredSecret.length < 32) {
  throw new Error('FATAL: JWT_SECRET environment variable (at least 32 characters) is required in production.');
}

// In non-production local dev without JWT_SECRET, use an ephemeral per-process CSPRNG secret (never a static literal).
const JWT_SECRET = configuredSecret || crypto.randomBytes(32).toString('hex');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

async function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    const userId = Number(decoded?.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Verify account still exists and enforce authoritative database role
    const { rows } = await pool.query('SELECT id, email, role FROM admins WHERE id = $1', [userId]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Account no longer active' });
    }

    req.user = rows[0];
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

async function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
      const userId = Number(decoded?.id);
      if (Number.isInteger(userId) && userId > 0) {
        const { rows } = await pool.query('SELECT id, email, role FROM admins WHERE id = $1', [userId]);
        req.user = rows[0] || null;
      } else {
        req.user = null;
      }
    } catch {
      req.user = null;
    }
  }
  return next();
}

function requireOwner(req, res, next) {
  if (!req.user || req.user.role !== 'Owner') {
    return res.status(403).json({ error: 'Owner permissions required' });
  }
  return next();
}

module.exports = {
  JWT_SECRET,
  requireAuth,
  optionalAuth,
  requireOwner,
};
