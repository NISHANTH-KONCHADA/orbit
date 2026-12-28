const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const asyncHandler = require('express-async-handler');
const { validationResult } = require('express-validator');
const { query, queryOne, execute, newId, nowIso } = require('../db/d1');
const { formatUser } = require('../db/mappers');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const AVATAR_COLORS = [
  '#F97316', '#8B5CF6', '#06B6D4', '#10B981', '#F59E0B',
  '#EF4444', '#3B82F6', '#EC4899', '#14B8A6', '#6366F1',
];

const getAvatarColor = (name) =>
  AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];

// ── @POST /api/auth/register ──────────────────────────────────────────────────
const register = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400);
    throw new Error(errors.array()[0].msg);
  }

  const { name, email, password, role } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const exists = await queryOne('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (exists) {
    res.status(409);
    throw new Error('Email already registered');
  }

  const id = newId();
  const now = nowIso();
  const hashedPassword = await bcrypt.hash(password, 12);
  const safeRole = ['Admin', 'Project Manager', 'Developer'].includes(role) ? role : 'Developer';
  const avatarColor = getAvatarColor(name.trim());

  await execute(
    `INSERT INTO users (id, name, email, password, role, avatar, avatar_color, is_active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?)`,
    [id, name.trim(), normalizedEmail, hashedPassword, safeRole, avatarColor, now, now]
  );

  const row = await queryOne('SELECT * FROM users WHERE id = ?', [id]);
  const user = formatUser(row);

  res.status(201).json({
    success: true,
    token: generateToken(user._id),
    user,
  });
});

// ── @POST /api/auth/login ─────────────────────────────────────────────────────
const login = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400);
    throw new Error(errors.array()[0].msg);
  }

  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const row = await queryOne('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
  if (!row) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const match = await bcrypt.compare(password, row.password);
  if (!match) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  const user = formatUser(row);

  res.json({
    success: true,
    token: generateToken(user._id),
    user,
  });
});

// ── @GET /api/auth/me ─────────────────────────────────────────────────────────
const getMe = asyncHandler(async (req, res) => {
  const row = await queryOne('SELECT * FROM users WHERE id = ?', [req.user._id]);
  const projectRows = await query(
    `SELECT DISTINCT p.id AS _id, p.name, p.key, p.icon, p.color
     FROM projects p
     LEFT JOIN project_members pm ON pm.project_id = p.id
     WHERE p.owner_id = ? OR pm.user_id = ?
     ORDER BY p.created_at DESC`,
    [req.user._id, req.user._id]
  );

  res.json({ success: true, user: formatUser(row, { projects: projectRows }) });
});

// ── @PUT /api/auth/me ─────────────────────────────────────────────────────────
const updateMe = asyncHandler(async (req, res) => {
  const existing = await queryOne('SELECT * FROM users WHERE id = ?', [req.user._id]);
  if (!existing) {
    res.status(404);
    throw new Error('User not found');
  }

  const name = req.body.name !== undefined ? req.body.name.trim() : existing.name;
  const avatar = req.body.avatar !== undefined ? req.body.avatar : existing.avatar;
  const now = nowIso();

  await execute(
    'UPDATE users SET name = ?, avatar = ?, updated_at = ? WHERE id = ?',
    [name, avatar, now, req.user._id]
  );

  const updated = await queryOne('SELECT * FROM users WHERE id = ?', [req.user._id]);
  res.json({ success: true, user: formatUser(updated) });
});

// ── @PUT /api/auth/change-password ───────────────────────────────────────────
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    res.status(400);
    throw new Error('New password must be at least 6 characters');
  }

  const row = await queryOne('SELECT * FROM users WHERE id = ?', [req.user._id]);
  const match = await bcrypt.compare(currentPassword || '', row.password);
  if (!match) {
    res.status(400);
    throw new Error('Current password is incorrect');
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  await execute(
    'UPDATE users SET password = ?, updated_at = ? WHERE id = ?',
    [hashedPassword, nowIso(), req.user._id]
  );

  res.json({ success: true, message: 'Password updated successfully' });
});

module.exports = { register, login, getMe, updateMe, changePassword };
