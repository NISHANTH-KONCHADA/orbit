const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const { queryOne } = require('../db/d1');
const { formatUser } = require('../db/mappers');

// ── Verify JWT ────────────────────────────────────────────────────────────────
const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    throw new Error('Not authorized — no token');
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const row = await queryOne('SELECT * FROM users WHERE id = ?', [decoded.id]);

    if (!row) {
      res.status(401);
      throw new Error('User not found');
    }

    req.user = formatUser(row);
    next();
  } catch {
    res.status(401);
    throw new Error('Not authorized — invalid token');
  }
});

// ── Role-Based Guard ──────────────────────────────────────────────────────────
const requireRole = (...roles) =>
  asyncHandler(async (req, res, next) => {
    if (!req.user) {
      res.status(401);
      throw new Error('Not authenticated');
    }

    if (!roles.includes(req.user.role)) {
      res.status(403);
      throw new Error(`Access denied — requires role: ${roles.join(' or ')}`);
    }

    next();
  });

module.exports = { protect, requireRole };
