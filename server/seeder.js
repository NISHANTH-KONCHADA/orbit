/**
 * Seeder — populates Cloudflare D1 with demo users, a project, and sample issues.
 * Run:   npm run seed
 * Clear: node seeder.js --clear
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { execute, executeScript, ping, queryOne, newId, nowIso } = require('./db/d1');

const CLEAR = process.argv.includes('--clear');

const DEMO_USERS = [
  { name: 'Alex Admin', email: 'admin@orbit.dev', role: 'Admin', avatarColor: '#F97316' },
  { name: 'Priya PM', email: 'pm@orbit.dev', role: 'Project Manager', avatarColor: '#8B5CF6' },
  { name: 'Dev Developer', email: 'dev@orbit.dev', role: 'Developer', avatarColor: '#06B6D4' },
];

const SAMPLE_ISSUES = [
  { title: 'Set up CI/CD pipeline', type: 'task', priority: 'high', status: 'done', description: 'Configure GitHub Actions for automated testing and deployment to Render.' },
  { title: 'Design system tokens', type: 'task', priority: 'medium', status: 'done', description: 'Define color tokens, typography, spacing in Tailwind config.' },
  { title: 'JWT auth flow broken on mobile', type: 'bug', priority: 'critical', status: 'in-progress', description: 'Token is not persisted in localStorage on iOS Safari. Needs investigation.' },
  { title: 'Implement drag-and-drop kanban', type: 'feature', priority: 'high', status: 'in-progress', description: 'Use @dnd-kit to enable dragging cards between columns with optimistic updates.' },
  { title: 'Add Google Gemini AI assistant', type: 'feature', priority: 'high', status: 'todo', description: 'Integrate floating chatbot with project context awareness using Gemini.' },
  { title: 'Sprint summary dashboard widget', type: 'feature', priority: 'medium', status: 'todo', description: 'Show sprint progress bar and completion stats on dashboard.' },
  { title: 'Dark mode toggle', type: 'feature', priority: 'low', status: 'todo', description: 'Implement dark mode using Tailwind class strategy with localStorage persistence.' },
  { title: 'Role-based access control', type: 'task', priority: 'high', status: 'review', description: 'Ensure Admin/PM/Developer roles restrict UI elements and API endpoints correctly.' },
  { title: 'Activity feed real-time updates', type: 'feature', priority: 'medium', status: 'backlog', description: 'Push new activity items via Socket.io to update dashboard feed live.' },
  { title: 'Comment thread on issues', type: 'feature', priority: 'medium', status: 'backlog', description: 'Allow users to add, view, and delete comments on issue detail modal.' },
  { title: 'Recharts donut chart for issue stats', type: 'feature', priority: 'medium', status: 'backlog', description: 'Show issues by status in a donut chart on the dashboard using Recharts.' },
  { title: 'Export sprint report as PDF', type: 'feature', priority: 'low', status: 'backlog', description: 'Allow users to download AI-generated sprint summary as a formatted PDF.' },
];

async function seed() {
  console.log('🔌 Connecting to Cloudflare D1...');
  await ping();
  console.log('✅ Connected to Cloudflare D1');

  // Ensure schema exists before seeding/clearing
  const schemaSql = fs.readFileSync(path.join(__dirname, 'db', 'schema.sql'), 'utf8');
  await executeScript(schemaSql);

  if (CLEAR) {
    await execute('DELETE FROM activities');
    await execute('DELETE FROM issue_history');
    await execute('DELETE FROM issue_comments');
    await execute('DELETE FROM issues');
    await execute('DELETE FROM project_members');
    await execute('DELETE FROM projects');
    await execute('DELETE FROM users');
    console.log('🗑️  Database cleared');
    process.exit(0);
  }

  const existingAdmin = await queryOne('SELECT id FROM users WHERE email = ?', ['admin@orbit.dev']);
  if (existingAdmin) {
    console.log('⚠️  Demo data already seeded. Run with --clear to reset.');
    process.exit(0);
  }

  const now = nowIso();
  const hashedPassword = await bcrypt.hash('orbit123', 12);
  const userIds = [];

  for (const u of DEMO_USERS) {
    const id = newId();
    userIds.push(id);
    await execute(
      `INSERT INTO users (id, name, email, password, role, avatar, avatar_color, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '', ?, 1, ?, ?)`,
      [id, u.name, u.email, hashedPassword, u.role, u.avatarColor, now, now]
    );
  }
  const [adminId, pmId, devId] = userIds;
  console.log(`👤 Created ${userIds.length} demo users (passwords hashed ✅)`);

  // Create project
  const projectId = newId();
  const sprintEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  await execute(
    `INSERT INTO projects (
      id, name, description, key, owner_id, status,
      sprint_name, sprint_start_date, sprint_end_date,
      icon, color, issue_counter, created_at, updated_at
    ) VALUES (?, ?, ?, 'ORB', ?, 'active', 'Sprint 1 — Foundation', ?, ?, '🚀', '#F97316', ?, ?, ?)`,
    [
      projectId,
      'Orbit — Tasks in Motion',
      'Full-stack project management app powered by Cloudflare D1 and Gemini AI',
      adminId,
      now,
      sprintEnd,
      SAMPLE_ISSUES.length,
      now,
      now,
    ]
  );

  await execute('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)', [projectId, adminId, 'Admin']);
  await execute('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)', [projectId, pmId, 'Project Manager']);
  await execute('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)', [projectId, devId, 'Developer']);
  console.log('📁 Created project: Orbit — Tasks in Motion');

  // Create sample issues
  const assignees = [adminId, pmId, devId, null];
  for (let i = 0; i < SAMPLE_ISSUES.length; i++) {
    const data = SAMPLE_ISSUES[i];
    const labels = data.type === 'bug' ? ['bug', 'needs-investigation'] : [data.type];
    const dueDate = i % 3 === 0 ? new Date(Date.now() + (i + 1) * 3 * 24 * 60 * 60 * 1000).toISOString() : null;

    await execute(
      `INSERT INTO issues (
        id, issue_id, title, description, acceptance_criteria,
        type, priority, status, project_id, assignee_id, reporter_id,
        labels, due_date, position, estimated_hours, ai_generated,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?)`,
      [
        newId(),
        `ORB-${i + 1}`,
        data.title,
        data.description,
        data.type,
        data.priority,
        data.status,
        projectId,
        assignees[i % assignees.length],
        adminId,
        JSON.stringify(labels),
        dueDate,
        i,
        now,
        now,
      ]
    );
  }
  console.log(`🎫 Created ${SAMPLE_ISSUES.length} sample issues`);

  // Seed activities
  const activities = [
    { userId: adminId, action: 'created_project', meta: { name: 'Orbit — Tasks in Motion' } },
    { userId: pmId, action: 'moved_issue', meta: { from: 'todo', to: 'in-progress', title: 'Implement drag-and-drop kanban' } },
    { userId: devId, action: 'commented', meta: { text: 'Working on the mobile fix now' } },
    { userId: adminId, action: 'moved_issue', meta: { from: 'in-progress', to: 'done', title: 'Set up CI/CD pipeline' } },
  ];

  for (const act of activities) {
    await execute(
      `INSERT INTO activities (id, user_id, project_id, action, issue_id, meta, created_at, updated_at)
       VALUES (?, ?, ?, ?, NULL, ?, ?, ?)`,
      [newId(), act.userId, projectId, act.action, JSON.stringify(act.meta), now, now]
    );
  }
  console.log('📊 Created activity entries');

  console.log('\n🎉 Seeding complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Test credentials:');
  console.log('  Admin:   admin@orbit.dev / orbit123');
  console.log('  PM:      pm@orbit.dev / orbit123');
  console.log('  Dev:     dev@orbit.dev / orbit123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
