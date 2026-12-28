const asyncHandler = require('express-async-handler');
const { query, queryOne, execute, newId, nowIso } = require('../db/d1');
const {
  formatProjectBase,
  getMembersForProjects,
  getProjectById,
  formatActivityRow,
} = require('../db/mappers');

// ── @GET /api/projects ────────────────────────────────────────────────────────
const getProjects = asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT DISTINCT p.*,
            o.id AS owner_id, o.name AS owner_name, o.email AS owner_email,
            o.avatar_color AS owner_avatar_color
     FROM projects p
     JOIN users o ON o.id = p.owner_id
     LEFT JOIN project_members pm ON pm.project_id = p.id
     WHERE p.owner_id = ? OR pm.user_id = ?
     ORDER BY p.created_at DESC`,
    [req.user._id, req.user._id]
  );

  const membersMap = await getMembersForProjects(rows.map((r) => r.id));
  const projects = rows.map((r) => formatProjectBase(r, membersMap.get(r.id) || []));

  res.json({ success: true, projects });
});

// ── @POST /api/projects ───────────────────────────────────────────────────────
const createProject = asyncHandler(async (req, res) => {
  const { name, description, key, icon, color } = req.body;
  const normalizedKey = (key || '').trim().toUpperCase();

  if (!name?.trim() || !normalizedKey) {
    res.status(400);
    throw new Error('Project name and key are required');
  }

  const keyExists = await queryOne('SELECT id FROM projects WHERE key = ?', [normalizedKey]);
  if (keyExists) {
    res.status(409);
    throw new Error(`Project key "${normalizedKey}" already exists`);
  }

  const id = newId();
  const now = nowIso();
  const sprintEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  await execute(
    `INSERT INTO projects (
      id, name, description, key, owner_id, status,
      sprint_name, sprint_start_date, sprint_end_date,
      icon, color, issue_counter, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'active', 'Sprint 1', ?, ?, ?, ?, 0, ?, ?)`,
    [
      id,
      name.trim(),
      (description || '').trim(),
      normalizedKey,
      req.user._id,
      now,
      sprintEnd,
      icon || '🚀',
      color || '#F97316',
      now,
      now,
    ]
  );

  await execute(
    'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
    [id, req.user._id, req.user.role]
  );

  const project = await getProjectById(id);
  res.status(201).json({ success: true, project });
});

// ── @GET /api/projects/:id ────────────────────────────────────────────────────
const getProject = asyncHandler(async (req, res) => {
  const project = await getProjectById(req.params.id);
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  res.json({ success: true, project });
});

// ── @PUT /api/projects/:id ────────────────────────────────────────────────────
const updateProject = asyncHandler(async (req, res) => {
  const existing = await queryOne('SELECT * FROM projects WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Project not found');
  }

  const { name, description, icon, color, currentSprint, status } = req.body;
  const now = nowIso();

  await execute(
    `UPDATE projects
     SET name = ?, description = ?, icon = ?, color = ?, status = ?,
         sprint_name = ?, sprint_start_date = ?, sprint_end_date = ?, updated_at = ?
     WHERE id = ?`,
    [
      name !== undefined ? name : existing.name,
      description !== undefined ? description : existing.description,
      icon !== undefined ? icon : existing.icon,
      color !== undefined ? color : existing.color,
      status !== undefined ? status : existing.status,
      currentSprint?.name ?? existing.sprint_name,
      currentSprint?.startDate ?? existing.sprint_start_date,
      currentSprint?.endDate ?? existing.sprint_end_date,
      now,
      req.params.id,
    ]
  );

  const project = await getProjectById(req.params.id);
  res.json({ success: true, project });
});

// ── @DELETE /api/projects/:id ─────────────────────────────────────────────────
const deleteProject = asyncHandler(async (req, res) => {
  const existing = await queryOne('SELECT id, owner_id FROM projects WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Project not found');
  }

  if (existing.owner_id !== req.user._id && req.user.role !== 'Admin') {
    res.status(403);
    throw new Error('Only the project owner or Admin can delete a project');
  }

  await execute('DELETE FROM projects WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Project deleted' });
});

// ── @POST /api/projects/:id/members ──────────────────────────────────────────
const addMember = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const userToAdd = await queryOne('SELECT id FROM users WHERE email = ?', [(email || '').trim().toLowerCase()]);
  if (!userToAdd) {
    res.status(404);
    throw new Error('User not found with that email');
  }

  const existingProject = await queryOne('SELECT id FROM projects WHERE id = ?', [req.params.id]);
  if (!existingProject) {
    res.status(404);
    throw new Error('Project not found');
  }

  const alreadyMember = await queryOne(
    'SELECT user_id FROM project_members WHERE project_id = ? AND user_id = ?',
    [req.params.id, userToAdd.id]
  );
  if (alreadyMember) {
    res.status(409);
    throw new Error('User is already a member');
  }

  const memberRole = ['Admin', 'Project Manager', 'Developer'].includes(role) ? role : 'Developer';
  await execute(
    'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
    [req.params.id, userToAdd.id, memberRole]
  );

  const project = await getProjectById(req.params.id);
  res.json({ success: true, project });
});

// ── @DELETE /api/projects/:id/members/:userId ─────────────────────────────────
const removeMember = asyncHandler(async (req, res) => {
  const existingProject = await queryOne('SELECT id FROM projects WHERE id = ?', [req.params.id]);
  if (!existingProject) {
    res.status(404);
    throw new Error('Project not found');
  }

  await execute(
    'DELETE FROM project_members WHERE project_id = ? AND user_id = ?',
    [req.params.id, req.params.userId]
  );

  res.json({ success: true, message: 'Member removed' });
});

// ── @GET /api/projects/:id/activity ──────────────────────────────────────────
const getActivity = asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT a.*,
            u.id AS user_id, u.name AS user_name, u.avatar_color AS user_avatar_color,
            i.id AS issue_ref_id, i.issue_id AS issue_ref_code, i.title AS issue_ref_title
     FROM activities a
     JOIN users u ON u.id = a.user_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.project_id = ?
     ORDER BY a.created_at DESC
     LIMIT 30`,
    [req.params.id]
  );

  res.json({ success: true, activities: rows.map(formatActivityRow) });
});

module.exports = {
  getProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember,
  getActivity,
};
