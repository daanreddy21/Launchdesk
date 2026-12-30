const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const { JWT_SECRET, requireAuth, requireOwner } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/login
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const { rows } = await pool.query(
      'SELECT id, email, password_hash, role, created_at FROM admins WHERE LOWER(email) = $1',
      [normalizedEmail]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const admin = rows[0];
    const valid = await bcrypt.compare(String(password), admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const expiresIn = rememberMe ? '30d' : '7d';
    const token = jwt.sign(
      { id: admin.id, email: admin.email, role: admin.role },
      JWT_SECRET,
      { expiresIn }
    );

    return res.json({
      token,
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
        created_at: admin.created_at,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to authenticate' });
  }
});

// GET /api/auth/me
router.get('/auth/me', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, role, created_at FROM admins WHERE id = $1',
      [req.user.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Admin user not found' });
    }
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Auth me error:', err);
    return res.status(500).json({ error: 'Failed to fetch current user' });
  }
});

// GET /api/users (Admin users & roles in Settings)
router.get('/users', requireAuth, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, role, created_at FROM admins ORDER BY id ASC'
    );
    return res.json({ users: rows });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Failed to list admin users' });
  }
});

// POST /api/users (Add admin user - Owner only)
router.post('/users', requireAuth, requireOwner, async (req, res) => {
  try {
    const { email, password, role } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const cleanRole = role === 'Owner' ? 'Owner' : 'Editor';
    const cleanEmail = String(email).trim().toLowerCase();
    const hash = await bcrypt.hash(String(password), 10);

    const { rows } = await pool.query(
      `INSERT INTO admins (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, email, role, created_at`,
      [cleanEmail, hash, cleanRole]
    );

    return res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'An admin with this email already exists' });
    }
    console.error('Create user error:', err);
    return res.status(500).json({ error: 'Failed to create admin user' });
  }
});

// DELETE /api/users/:id
router.delete('/users/:id', requireAuth, requireOwner, async (req, res) => {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'Cannot delete your own account' });
    }
    const result = await pool.query('DELETE FROM admins WHERE id = $1 RETURNING id', [targetId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Admin user not found' });
    }
    return res.json({ deleted: true, id: targetId });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ error: 'Failed to delete admin user' });
  }
});

module.exports = router;
