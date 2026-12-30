const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'launchdesk-dev-secret-change-in-production';

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim();
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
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
