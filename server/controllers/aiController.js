const asyncHandler = require('express-async-handler');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { query, queryOne } = require('../db/d1');
const { getProjectById } = require('../db/mappers');

// ── Multi-key rotation setup ──────────────────────────────────────────────────
const getApiKeys = () =>
  [
    process.env.GEMINI_KEY_1,
    process.env.GEMINI_KEY_2,
    process.env.GEMINI_KEY_3,
    process.env.GEMINI_API_KEY,
  ].filter(Boolean);

const MODELS = [
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
];

let currentKeyIndex = 0;

const isRetryableError = (err) => {
  const msg = (err.message || '').toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('quota') ||
    msg.includes('rate') ||
    msg.includes('404') ||
    msg.includes('not found')
  );
};

const generateWithRotation = async (buildRequest) => {
  const apiKeys = getApiKeys();
  if (!apiKeys.length) {
    throw new Error('No Gemini API keys configured.');
  }

  let attempts = 0;
  let keyIdx = currentKeyIndex % apiKeys.length;

  while (attempts < apiKeys.length * MODELS.length) {
    const key = apiKeys[keyIdx];
    for (const modelName of MODELS) {
      attempts++;
      try {
        console.log(`🤖 AI: trying key #${keyIdx + 1} / model ${modelName}`);
        const genAI = new GoogleGenerativeAI(key);
        const result = await buildRequest(genAI, modelName);
        currentKeyIndex = keyIdx;
        console.log(`✅ AI: success with key #${keyIdx + 1} / ${modelName}`);
        return result;
      } catch (err) {
        console.warn(`⚠️  AI key #${keyIdx + 1} / ${modelName} failed: ${err.message?.slice(0, 80)}`);
        if (!isRetryableError(err)) throw err;
      }
    }
    keyIdx = (keyIdx + 1) % apiKeys.length;
  }

  throw new Error('All Gemini API keys have exceeded their quota. Please try again in a few minutes.');
};

const parseJSON = (text) => {
  try {
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
};

// ── @POST /api/ai/generate-task ───────────────────────────────────────────────
const generateTask = asyncHandler(async (req, res) => {
  const { title, projectId } = req.body;
  if (!title) {
    res.status(400);
    throw new Error('Task title is required');
  }

  let projectContext = '';
  if (projectId) {
    const proj = await queryOne('SELECT name, description FROM projects WHERE id = ?', [projectId]);
    if (proj) projectContext = `Project: ${proj.name}. ${proj.description}`;
  }

  const prompt = `Generate a professional task description for a software project.

Task title: "${title}"
Project type: Web application (React + Express + Cloudflare D1)
${projectContext ? `Project context: ${projectContext}` : ''}

Return a JSON object with exactly these fields:
{
  "description": "2-3 sentence clear description of what needs to be done",
  "acceptanceCriteria": ["criterion 1", "criterion 2", "criterion 3"],
  "suggestedPriority": "low|medium|high|critical",
  "suggestedLabels": ["label1", "label2"],
  "estimatedHours": number
}

Only return valid JSON. No extra text. No markdown code fences.`;

  const text = await generateWithRotation(async (genAI, modelName) => {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    return result.response.text();
  });

  const parsed = parseJSON(text);
  if (!parsed) {
    res.status(500);
    throw new Error('AI returned invalid JSON — please try again');
  }
  res.json({ success: true, data: parsed });
});

// ── @POST /api/ai/chat ────────────────────────────────────────────────────────
const chat = asyncHandler(async (req, res) => {
  const { message, projectId, history = [] } = req.body;
  if (!message) {
    res.status(400);
    throw new Error('Message is required');
  }

  let projectContext = '';
  if (projectId) {
    const proj = await getProjectById(projectId);
    if (proj) {
      const issues = await query(
        `SELECT i.title, i.status, i.priority, i.type, u.name AS assignee_name
         FROM issues i
         LEFT JOIN users u ON u.id = i.assignee_id
         WHERE i.project_id = ?
         LIMIT 50`,
        [projectId]
      );

      const stats = {
        total: issues.length,
        done: issues.filter((i) => i.status === 'done').length,
        inProgress: issues.filter((i) => i.status === 'in-progress').length,
        backlog: issues.filter((i) => i.status === 'backlog').length,
        critical: issues.filter((i) => i.priority === 'critical').length,
      };

      const memberNames = proj.members.map((m) => `${m.user?.name} (${m.role})`).join(', ');
      projectContext = `
Current project: ${proj.name} | Sprint: ${proj.currentSprint?.name}
Issues: ${stats.total} total | ${stats.done} done | ${stats.inProgress} in-progress | ${stats.backlog} backlog | ${stats.critical} critical
Team: ${memberNames}
Recent: ${issues.slice(0, 10).map((i) => `${i.title} [${i.status}/${i.priority}]`).join(', ')}`;
    }
  }

  const systemPrompt = `You are Orbit AI, a project management assistant for a Jira-like tool called Orbit.
You help developers manage tasks, write descriptions, summarize sprints, and identify blockers.
${projectContext}
Rules: Be concise. Use bullet points. Keep responses under 200 words unless writing a detailed report.`;

  const reply = await generateWithRotation(async (genAI, modelName) => {
    const model = genAI.getGenerativeModel({ model: modelName, systemInstruction: systemPrompt });
    const chatSession = model.startChat({
      history: history.map((h) => ({ role: h.role, parts: [{ text: h.content }] })),
    });
    const result = await chatSession.sendMessage(message);
    return result.response.text();
  });

  res.json({ success: true, reply });
});

// ── @POST /api/ai/sprint-summary ──────────────────────────────────────────────
const sprintSummary = asyncHandler(async (req, res) => {
  const { projectId } = req.body;
  if (!projectId) {
    res.status(400);
    throw new Error('projectId is required');
  }

  const project = await queryOne(
    'SELECT name, sprint_name FROM projects WHERE id = ?',
    [projectId]
  );
  if (!project) {
    res.status(404);
    throw new Error('Project not found');
  }

  const issues = await query(
    `SELECT i.title, i.status, i.priority, i.type, i.due_date, u.name AS assignee_name
     FROM issues i
     LEFT JOIN users u ON u.id = i.assignee_id
     WHERE i.project_id = ?`,
    [projectId]
  );

  const issueData = issues.map((i) => ({
    title: i.title,
    status: i.status,
    priority: i.priority,
    type: i.type,
    assignee: i.assignee_name || 'Unassigned',
    overdue: Boolean(i.due_date && new Date(i.due_date) < new Date() && i.status !== 'done'),
  }));

  const prompt = `Analyze this sprint data and write a concise summary report.

Project: ${project.name}
Sprint: ${project.sprint_name}
Issues: ${JSON.stringify(issueData)}

Write a report with:
1. Overall progress (1 sentence with percentages)
2. Key completions (bullet list, max 3)
3. Blockers identified (critical or overdue issues)
4. Recommendation for next sprint (1 sentence)

Keep it under 200 words. Be direct. Use markdown formatting.`;

  const summary = await generateWithRotation(async (genAI, modelName) => {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    return result.response.text();
  });

  res.json({ success: true, summary });
});

// ── @POST /api/ai/auto-label ──────────────────────────────────────────────────
const autoLabel = asyncHandler(async (req, res) => {
  const { description } = req.body;
  if (!description) {
    res.status(400);
    throw new Error('Description is required');
  }

  const prompt = `Given this bug/feature description, suggest 2-4 labels.
Description: "${description}"
Return JSON: { "labels": ["label1", "label2"] }
Label examples: bug, frontend, backend, api, auth, ui, performance, database, critical, design, testing
Only return valid JSON.`;

  const text = await generateWithRotation(async (genAI, modelName) => {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent(prompt);
    return result.response.text();
  });

  const parsed = parseJSON(text);
  res.json({ success: true, labels: parsed?.labels || [] });
});

// ── @GET /api/ai/status ───────────────────────────────────────────────────────
const keyStatus = asyncHandler(async (_req, res) => {
  res.json({
    totalKeys: getApiKeys().length,
    activeKeyIndex: currentKeyIndex + 1,
    models: MODELS,
  });
});

module.exports = { generateTask, chat, sprintSummary, autoLabel, keyStatus };
