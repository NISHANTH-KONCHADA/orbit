const asyncHandler = require('express-async-handler');
const { query, queryOne, execute, newId, nowIso } = require('../db/d1');
const {
  ISSUE_SELECT_SQL,
  formatIssueRow,
  getIssueById,
  getCommentsForIssue,
} = require('../db/mappers');

// ── Helper: log activity (non-critical) ───────────────────────────────────────
const logActivity = async (userId, projectId, action, issueId = null, meta = {}) => {
  try {
    const now = nowIso();
    await execute(
      `INSERT INTO activities (id, user_id, project_id, action, issue_id, meta, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [newId(), userId, projectId, action, issueId, JSON.stringify(meta), now, now]
    );
  } catch {
    // non-critical
  }
};

// ── Helper: atomic human-readable issue key (e.g. ORB-13) ─────────────────────
const nextIssueCode = async (projectId) => {
  const row = await queryOne(
    'UPDATE projects SET issue_counter = issue_counter + 1 WHERE id = ? RETURNING key, issue_counter',
    [projectId]
  );
  if (!row) {
    throw new Error('Project not found');
  }
  return `${row.key}-${row.issue_counter}`;
};

// ── Helper: batch-load comments for issue list (prevents N+1) ─────────────────
const getCommentsByIssueIds = async (issueIds) => {
  if (!issueIds.length) return new Map();
  const placeholders = issueIds.map(() => '?').join(', ');
  const rows = await query(
    `SELECT c.id, c.issue_id, c.text, c.created_at, c.updated_at,
            u.id AS user_id, u.name AS user_name, u.avatar_color AS user_avatar_color
     FROM issue_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.issue_id IN (${placeholders})
     ORDER BY c.created_at ASC`,
    issueIds
  );

  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.issue_id)) map.set(r.issue_id, []);
    map.get(r.issue_id).push({
      _id: r.id,
      user: {
        _id: r.user_id,
        name: r.user_name,
        avatarColor: r.user_avatar_color || '#F97316',
      },
      text: r.text,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    });
  }
  return map;
};

// ── @GET /api/issues?project=:id ──────────────────────────────────────────────
const getIssues = asyncHandler(async (req, res) => {
  const { project, status, priority, type, assignee } = req.query;
  const conditions = [];
  const params = [];

  if (project) {
    conditions.push('i.project_id = ?');
    params.push(project);
  }
  if (status) {
    conditions.push('i.status = ?');
    params.push(status);
  }
  if (priority) {
    conditions.push('i.priority = ?');
    params.push(priority);
  }
  if (type) {
    conditions.push('i.type = ?');
    params.push(type);
  }
  if (assignee) {
    conditions.push('i.assignee_id = ?');
    params.push(assignee);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const rows = await query(
    `${ISSUE_SELECT_SQL} ${whereClause} ORDER BY i.status ASC, i.position ASC, i.created_at DESC`,
    params
  );

  const commentsMap = await getCommentsByIssueIds(rows.map((r) => r.id));
  const issues = rows.map((r) => formatIssueRow(r, commentsMap.get(r.id) || []));

  res.json({ success: true, issues });
});

// ── @POST /api/issues ─────────────────────────────────────────────────────────
const createIssue = asyncHandler(async (req, res) => {
  const {
    title, description, acceptanceCriteria, type, priority,
    status, project, assignee, labels, dueDate, position,
    estimatedHours, aiGenerated,
  } = req.body;

  if (!title?.trim() || !project) {
    res.status(400);
    throw new Error('Title and project are required');
  }

  const issueCode = await nextIssueCode(project);
  const id = newId();
  const now = nowIso();

  await execute(
    `INSERT INTO issues (
      id, issue_id, title, description, acceptance_criteria,
      type, priority, status, project_id, assignee_id, reporter_id,
      labels, due_date, position, estimated_hours, ai_generated,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      issueCode,
      title.trim(),
      description || '',
      JSON.stringify(Array.isArray(acceptanceCriteria) ? acceptanceCriteria : []),
      type || 'task',
      priority || 'medium',
      status || 'backlog',
      project,
      assignee || null,
      req.user._id,
      JSON.stringify(Array.isArray(labels) ? labels : []),
      dueDate || null,
      Number.isFinite(position) ? position : 0,
      estimatedHours ?? null,
      aiGenerated ? 1 : 0,
      now,
      now,
    ]
  );

  const issue = await getIssueById(id, { includeDetails: true });
  await logActivity(req.user._id, project, 'created_issue', issue._id, { title: issue.title });

  req.io?.to(`project:${project}`).emit('issue:created', issue);
  res.status(201).json({ success: true, issue });
});

// ── @GET /api/issues/:id ──────────────────────────────────────────────────────
const getIssue = asyncHandler(async (req, res) => {
  const issue = await getIssueById(req.params.id, { includeDetails: true });
  if (!issue) {
    res.status(404);
    throw new Error('Issue not found');
  }

  res.json({ success: true, issue });
});

// ── @PUT /api/issues/:id ──────────────────────────────────────────────────────
const updateIssue = asyncHandler(async (req, res) => {
  const existing = await queryOne('SELECT * FROM issues WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Issue not found');
  }

  const {
    title, description, acceptanceCriteria, type, priority,
    status, assignee, labels, dueDate, estimatedHours,
  } = req.body;

  const nextStatus = status !== undefined ? status : existing.status;
  const statusChanged = nextStatus !== existing.status;
  const now = nowIso();

  await execute(
    `UPDATE issues
     SET title = ?, description = ?, acceptance_criteria = ?,
         type = ?, priority = ?, status = ?, assignee_id = ?,
         labels = ?, due_date = ?, estimated_hours = ?, updated_at = ?
     WHERE id = ?`,
    [
      title !== undefined ? title : existing.title,
      description !== undefined ? description : existing.description,
      acceptanceCriteria !== undefined
        ? JSON.stringify(Array.isArray(acceptanceCriteria) ? acceptanceCriteria : [])
        : existing.acceptance_criteria,
      type !== undefined ? type : existing.type,
      priority !== undefined ? priority : existing.priority,
      nextStatus,
      assignee !== undefined ? (assignee || null) : existing.assignee_id,
      labels !== undefined
        ? JSON.stringify(Array.isArray(labels) ? labels : [])
        : existing.labels,
      dueDate !== undefined ? (dueDate || null) : existing.due_date,
      estimatedHours !== undefined ? (estimatedHours ?? null) : existing.estimated_hours,
      now,
      req.params.id,
    ]
  );

  if (statusChanged) {
    await execute(
      `INSERT INTO issue_history (id, issue_id, from_status, to_status, changed_by, changed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [newId(), req.params.id, existing.status, nextStatus, req.user._id, now]
    );
  }

  const issue = await getIssueById(req.params.id, { includeDetails: true });

  if (statusChanged) {
    await logActivity(req.user._id, existing.project_id, 'moved_issue', issue._id, {
      from: existing.status,
      to: nextStatus,
    });
    req.io?.to(`project:${existing.project_id}`).emit('issue:moved', {
      issueId: issue._id,
      from: existing.status,
      to: nextStatus,
      issue,
    });
  } else {
    req.io?.to(`project:${existing.project_id}`).emit('issue:updated', issue);
  }

  res.json({ success: true, issue });
});

// ── @PATCH /api/issues/:id/move ───────────────────────────────────────────────
const moveIssue = asyncHandler(async (req, res) => {
  const { status, position } = req.body;
  const existing = await queryOne('SELECT * FROM issues WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Issue not found');
  }

  const wasStatus = existing.status;
  const nextStatus = status !== undefined ? status : wasStatus;
  const nextPos = position !== undefined ? position : existing.position;
  const now = nowIso();

  await execute(
    'UPDATE issues SET status = ?, position = ?, updated_at = ? WHERE id = ?',
    [nextStatus, nextPos, now, req.params.id]
  );

  if (wasStatus !== nextStatus) {
    await execute(
      `INSERT INTO issue_history (id, issue_id, from_status, to_status, changed_by, changed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [newId(), req.params.id, wasStatus, nextStatus, req.user._id, now]
    );
    await logActivity(req.user._id, existing.project_id, 'moved_issue', existing.id, {
      from: wasStatus,
      to: nextStatus,
    });
  }

  const issue = await getIssueById(req.params.id, { includeDetails: true });

  req.io?.to(`project:${existing.project_id}`).emit('issue:moved', {
    issueId: issue._id,
    from: wasStatus,
    to: nextStatus,
    issue,
  });

  res.json({ success: true, issue });
});

// ── @DELETE /api/issues/:id ───────────────────────────────────────────────────
const deleteIssue = asyncHandler(async (req, res) => {
  const existing = await queryOne('SELECT id, project_id, title FROM issues WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Issue not found');
  }

  await execute('DELETE FROM issues WHERE id = ?', [req.params.id]);
  await logActivity(req.user._id, existing.project_id, 'deleted_issue', null, { title: existing.title });
  req.io?.to(`project:${existing.project_id}`).emit('issue:deleted', { issueId: req.params.id });

  res.json({ success: true, message: 'Issue deleted' });
});

// ── @POST /api/issues/:id/comments ────────────────────────────────────────────
const addComment = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) {
    res.status(400);
    throw new Error('Comment text is required');
  }

  const existing = await queryOne('SELECT id, project_id FROM issues WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Issue not found');
  }

  const now = nowIso();
  await execute(
    `INSERT INTO issue_comments (id, issue_id, user_id, text, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [newId(), req.params.id, req.user._id, text.trim(), now, now]
  );

  const issue = await getIssueById(req.params.id, { includeDetails: true });
  await logActivity(req.user._id, existing.project_id, 'commented', existing.id, {
    text: text.trim().slice(0, 50),
  });
  req.io?.to(`project:${existing.project_id}`).emit('issue:commented', {
    issueId: issue._id,
    issue,
  });

  res.json({ success: true, comments: issue.comments });
});

// ── @DELETE /api/issues/:id/comments/:commentId ───────────────────────────────
const deleteComment = asyncHandler(async (req, res) => {
  const existing = await queryOne('SELECT id FROM issues WHERE id = ?', [req.params.id]);
  if (!existing) {
    res.status(404);
    throw new Error('Issue not found');
  }

  await execute(
    'DELETE FROM issue_comments WHERE id = ? AND issue_id = ?',
    [req.params.commentId, req.params.id]
  );

  const comments = await getCommentsForIssue(req.params.id);
  res.json({ success: true, comments });
});

module.exports = {
  getIssues,
  createIssue,
  getIssue,
  updateIssue,
  moveIssue,
  deleteIssue,
  addComment,
  deleteComment,
};
