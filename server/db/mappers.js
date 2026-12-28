/**
 * Serializers mapping flat Cloudflare D1 SQLite rows into the nested JSON
 * shape expected by the Orbit React client (keeping `_id` string keys).
 */
const { query, queryOne } = require('./d1');

const safeJsonParse = (value, fallback) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const formatUser = (row, { includePassword = false, projects = undefined } = {}) => {
  if (!row) return null;
  const user = {
    _id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatar: row.avatar || '',
    avatarColor: row.avatar_color || '#F97316',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePassword) user.password = row.password;
  if (projects !== undefined) user.projects = projects;
  return user;
};

const formatUserRef = (prefix, row) => {
  const id = row[`${prefix}_id`];
  if (!id) return null;
  const ref = {
    _id: id,
    name: row[`${prefix}_name`],
    avatarColor: row[`${prefix}_avatar_color`] || '#F97316',
  };
  if (row[`${prefix}_email`] !== undefined) ref.email = row[`${prefix}_email`];
  if (row[`${prefix}_role`] !== undefined) ref.role = row[`${prefix}_role`];
  return ref;
};

const formatProjectBase = (row, members = []) => ({
  _id: row.id,
  name: row.name,
  description: row.description || '',
  key: row.key,
  owner: formatUserRef('owner', row) || row.owner_id,
  members,
  status: row.status,
  currentSprint: {
    name: row.sprint_name,
    startDate: row.sprint_start_date,
    endDate: row.sprint_end_date,
  },
  icon: row.icon || '🚀',
  color: row.color || '#F97316',
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const getMembersForProjects = async (projectIds) => {
  if (!projectIds.length) return new Map();
  const placeholders = projectIds.map(() => '?').join(', ');
  const rows = await query(
    `SELECT pm.project_id, pm.role AS member_role,
            u.id AS user_id, u.name AS user_name, u.email AS user_email,
            u.avatar_color AS user_avatar_color, u.role AS user_role
     FROM project_members pm
     JOIN users u ON u.id = pm.user_id
     WHERE pm.project_id IN (${placeholders})`,
    projectIds
  );

  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.project_id)) map.set(r.project_id, []);
    map.get(r.project_id).push({
      user: formatUserRef('user', r),
      role: r.member_role,
    });
  }
  return map;
};

const getProjectById = async (id) => {
  const row = await queryOne(
    `SELECT p.*,
            o.id AS owner_id, o.name AS owner_name, o.email AS owner_email,
            o.avatar_color AS owner_avatar_color, o.role AS owner_role
     FROM projects p
     JOIN users o ON o.id = p.owner_id
     WHERE p.id = ?`,
    [id]
  );
  if (!row) return null;
  const membersMap = await getMembersForProjects([id]);
  return formatProjectBase(row, membersMap.get(id) || []);
};

const getCommentsForIssue = async (issueId) => {
  const rows = await query(
    `SELECT c.id, c.text, c.created_at, c.updated_at,
            u.id AS user_id, u.name AS user_name, u.avatar_color AS user_avatar_color
     FROM issue_comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.issue_id = ?
     ORDER BY c.created_at ASC`,
    [issueId]
  );

  return rows.map((r) => ({
    _id: r.id,
    user: formatUserRef('user', r),
    text: r.text,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
};

const getHistoryForIssue = async (issueId) => {
  const rows = await query(
    `SELECT h.id, h.from_status, h.to_status, h.changed_at, h.changed_by
     FROM issue_history h
     WHERE h.issue_id = ?
     ORDER BY h.changed_at ASC`,
    [issueId]
  );

  return rows.map((r) => ({
    _id: r.id,
    from: r.from_status,
    to: r.to_status,
    changedBy: r.changed_by,
    changedAt: r.changed_at,
  }));
};

const formatIssueRow = (row, comments = [], history = []) => ({
  _id: row.id,
  issueId: row.issue_id,
  title: row.title,
  description: row.description || '',
  acceptanceCriteria: safeJsonParse(row.acceptance_criteria, []),
  type: row.type,
  priority: row.priority,
  status: row.status,
  project: row.project_id,
  assignee: row.assignee_id ? formatUserRef('assignee', row) : null,
  reporter: row.reporter_id ? formatUserRef('reporter', row) : null,
  comments,
  labels: safeJsonParse(row.labels, []),
  dueDate: row.due_date || null,
  position: row.position ?? 0,
  estimatedHours: row.estimated_hours ?? null,
  aiGenerated: Boolean(row.ai_generated),
  history,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const ISSUE_SELECT_SQL = `
  SELECT i.*,
         a.id AS assignee_id, a.name AS assignee_name, a.email AS assignee_email,
         a.avatar_color AS assignee_avatar_color, a.role AS assignee_role,
         r.id AS reporter_id, r.name AS reporter_name, r.email AS reporter_email,
         r.avatar_color AS reporter_avatar_color, r.role AS reporter_role
  FROM issues i
  LEFT JOIN users a ON a.id = i.assignee_id
  JOIN users r ON r.id = i.reporter_id
`;

const getIssueById = async (id, { includeDetails = true } = {}) => {
  const row = await queryOne(`${ISSUE_SELECT_SQL} WHERE i.id = ?`, [id]);
  if (!row) return null;
  if (!includeDetails) return formatIssueRow(row);
  const [comments, history] = await Promise.all([
    getCommentsForIssue(id),
    getHistoryForIssue(id),
  ]);
  return formatIssueRow(row, comments, history);
};

const formatActivityRow = (row) => ({
  _id: row.id,
  user: row.user_id ? formatUserRef('user', row) : null,
  project: row.project_id,
  action: row.action,
  issue: row.issue_ref_id
    ? { _id: row.issue_ref_id, issueId: row.issue_ref_code, title: row.issue_ref_title }
    : null,
  meta: safeJsonParse(row.meta, {}),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

module.exports = {
  safeJsonParse,
  formatUser,
  formatProjectBase,
  getMembersForProjects,
  getProjectById,
  getCommentsForIssue,
  getHistoryForIssue,
  formatIssueRow,
  ISSUE_SELECT_SQL,
  getIssueById,
  formatActivityRow,
};
