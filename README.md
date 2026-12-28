<div align="center">

<img src="client/public/orbit-icon.svg" width="56" alt="Orbit logo" />

# Orbit — Tasks in Motion

**Minimal, real-time project management powered by React, Express, Cloudflare D1, and Google Gemini AI.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-orbit--tasks--in--motion.vercel.app-F97316?style=flat-square)](https://orbit-tasks-in-motion.vercel.app)
[![API Health](https://img.shields.io/badge/API-orbit--zk9e.onrender.com-111111?style=flat-square)](https://orbit-zk9e.onrender.com/api/health)
[![GitHub](https://img.shields.io/badge/GitHub-NISHANTH--KONCHADA%2Forbit-181717?style=flat-square&logo=github)](https://github.com/NISHANTH-KONCHADA/orbit)

</div>

---

## Overview

Orbit brings sprint planning, Kanban tracking, team roles, and Gemini AI into one calm workspace. It ships with a minimal full-viewport dark glass landing page, instant one-click demo access, real-time board synchronization over Socket.io, serverless SQL persistence on **Cloudflare D1**, and automatic Gemini API key + model rotation.

### Key Features
- **Minimal Landing Experience** — Full-viewport dark glass hero with ambient motion, live local clock, and an interactive preview modal for one-click demo access (`Admin`, `Project Manager`, `Developer`).
- **Kanban Board** — 5 columns (`Backlog`, `To Do`, `In Progress`, `Review`, `Done`) with `@dnd-kit` drag-and-drop and live Socket.io updates.
- **Issue Management** — Bugs, features, tasks, and stories with atomic issue keys (`ORB-1`, `ORB-2`, ...), priorities, assignees, labels, due dates, inline editing, status history, and comment threads.
- **Dashboard & Analytics** — Sprint progress, status donut chart, priority bar chart, live activity feed, and AI-generated sprint summaries.
- **Cloudflare D1 Storage** — Relational SQLite database accessed through the Cloudflare D1 REST API (`users`, `projects`, `project_members`, `issues`, `issue_comments`, `issue_history`, `activities`).
- **Gemini AI Assistant** — Task generation from a title, auto-labeling, sprint summaries, and a floating context-aware chatbot with 3-key rotation across `gemini-2.5-flash`, `gemini-2.0-flash-lite`, and `gemini-2.0-flash`.
- **Auth & Roles** — JWT authentication with bcrypt hashing and `Admin`, `Project Manager`, and `Developer` roles.
- **Dark & Light Mode** — Persistent workspace theme toggle with Orbit's `#F97316` accent palette.

---

## Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 19, Vite 8, Tailwind CSS 3, React Router 7, `@dnd-kit`, Recharts, Socket.io Client, Axios, React Hot Toast, Lucide React, React Markdown |
| **Typography** | Space Grotesk (display), DM Sans (landing UI), Inter (workspace UI) |
| **Backend** | Node.js 18+, Express 4, Socket.io 4, JWT, bcryptjs, express-validator, Morgan |
| **Database** | Cloudflare D1 (SQLite via REST API) |
| **AI** | Google Generative AI SDK (`@google/generative-ai`) with multi-key and model fallback rotation |
| **Hosting** | Vercel (client), Render (API), Cloudflare D1 (database) |

---

## Architecture

```mermaid
graph LR
  Client["React + Vite (Vercel)"] -->|HTTPS REST| API["Express API (Render)"]
  Client <-->|WebSocket| Socket["Socket.io Server"]
  API -->|D1 REST API| D1["Cloudflare D1 (SQLite)"]
  API --> Gemini["Gemini AI (3-Key Rotation)"]
```

---

## Project Structure

```text
orbit/
├── README.md
├── render.yaml
├── server/
│   ├── server.js                 # Express + Socket.io entry point
│   ├── seeder.js                 # D1 schema init + demo data seeder
│   ├── .env.example
│   ├── db/
│   │   ├── d1.js                 # Cloudflare D1 REST API client
│   │   ├── schema.sql            # SQLite schema & indexes
│   │   ├── init.js               # Schema initializer script
│   │   └── mappers.js            # SQL row → API JSON serializers
│   ├── controllers/              # Auth, Project, Issue, AI
│   ├── routes/                   # /api/auth, /api/projects, /api/issues, /api/ai
│   ├── middleware/               # JWT auth + global error handler
│   └── socket/                   # Real-time project rooms & events
└── client/
    ├── index.html
    ├── vite.config.js
    ├── tailwind.config.js
    ├── vercel.json
    ├── .env.example
    ├── public/
    │   └── orbit-icon.svg        # Custom Orbit brand mark & favicon
    └── src/
        ├── App.jsx               # Routes + production keep-alive ping
        ├── main.jsx
        ├── index.css             # Shared design system & workspace styles
        ├── context/              # AuthContext, ProjectContext
        ├── hooks/                # useAuth, useSocket
        ├── services/             # api.js, aiService.js
        ├── utils/                # constants.js, helpers.js
        ├── components/           # ai, issue, kanban, layout, project, ui
        └── pages/
            ├── LandingPage.jsx   # Minimal dark glass landing + demo modal
            ├── LandingPage.css
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx
            ├── Board.jsx
            ├── Issues.jsx
            └── Settings.jsx
```

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm 9+
- Cloudflare account with a **D1 database** and an **API token** with `D1:Edit` permission
- Google Gemini API key from [AI Studio](https://aistudio.google.com/apikey)

### 1. Clone & Install

```bash
git clone https://github.com/NISHANTH-KONCHADA/orbit.git
cd orbit

cd server && npm install && cp .env.example .env
cd ../client && npm install && cp .env.example .env
```

### 2. Configure Cloudflare D1

1. In the Cloudflare Dashboard → **Storage & Databases → D1 SQL Database**, create a database (e.g. `orbit-db`) and copy its **Database ID** (UUID) and your **Account ID**.
2. In **My Profile → API Tokens**, create a token with **Account → D1 → Edit** permission.
3. Fill in **`server/.env`**:

```env
CLOUDFLARE_ACCOUNT_ID=your_cloudflare_account_id
CLOUDFLARE_DATABASE_ID=your_d1_database_uuid
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token_with_d1_edit

JWT_SECRET=your_super_secret_jwt_key_min_32_chars
GEMINI_KEY_1=AIza...
GEMINI_KEY_2=AIza...   # optional
GEMINI_KEY_3=AIza...   # optional
CLIENT_URL=http://localhost:5173
PORT=5000
```

**`client/.env`**
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 3. Initialize Schema, Seed & Run

```bash
# Apply D1 schema and seed demo data
cd server
npm run db:init
npm run seed

# Start backend (http://localhost:5000)
npm run dev

# In a second terminal, start frontend (http://localhost:5173)
cd client
npm run dev
```

To reset demo data later:
```bash
cd server
node seeder.js --clear && npm run seed
```

---

## API Reference

### Auth (`/api/auth`)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/register` | Create account | No |
| `POST` | `/login` | Sign in and receive JWT | No |
| `GET` | `/me` | Get current user | Yes |
| `PUT` | `/me` | Update current user profile | Yes |
| `PUT` | `/change-password` | Change password | Yes |

### Projects (`/api/projects`)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/` | List user projects | Yes |
| `POST` | `/` | Create project | Yes |
| `GET` | `/:id` | Get project details | Yes |
| `PUT` | `/:id` | Update project | Yes |
| `DELETE` | `/:id` | Delete project | Yes |
| `POST` | `/:id/members` | Add project member | Yes |
| `DELETE` | `/:id/members/:userId` | Remove project member | Yes |
| `GET` | `/:id/activity` | Get project activity feed | Yes |

### Issues (`/api/issues`)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/?project=:id` | List project issues | Yes |
| `POST` | `/` | Create issue | Yes |
| `GET` | `/:id` | Get issue details | Yes |
| `PUT` | `/:id` | Update issue | Yes |
| `PATCH` | `/:id/move` | Move issue across columns/positions | Yes |
| `DELETE` | `/:id` | Delete issue | Yes |
| `POST` | `/:id/comments` | Add comment | Yes |
| `DELETE` | `/:id/comments/:commentId` | Delete comment | Yes |

### AI (`/api/ai`) & System
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/ai/generate-task` | Generate task details from a title | Yes |
| `POST` | `/api/ai/chat` | Project-aware AI chat | Yes |
| `POST` | `/api/ai/sprint-summary` | Generate markdown sprint report | Yes |
| `POST` | `/api/ai/auto-label` | Suggest labels from issue text | Yes |
| `GET` | `/api/ai/status` | Inspect active key index and models | Yes |
| `GET` | `/api/health` | Service + D1 health check | No |

---

## Demo Credentials

All demo accounts share password **`orbit123`** (also accessible with one click from the landing page's **Watch Demo** modal or the `/login` page):

| Role | Email |
|------|-------|
| Admin | `admin@orbit.dev` |
| Project Manager | `pm@orbit.dev` |
| Developer | `dev@orbit.dev` |

---

## Deployment

- **Backend (Render):** Auto-configured by [`render.yaml`](render.yaml) with root directory `server`. Set `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_DATABASE_ID`, `CLOUDFLARE_API_TOKEN`, `JWT_SECRET`, `GEMINI_KEY_1..3`, and `CLIENT_URL` in Render.
- **Frontend (Vercel):** Auto-configured by [`client/vercel.json`](client/vercel.json) with root directory `client`. Set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render API URL.

> Note: Render's free tier sleeps when idle; the client pings `/api/health` every 10 minutes in production to keep it warm.

---

## Scripts

```bash
# server/
npm run db:init  # apply db/schema.sql to Cloudflare D1
npm run seed     # seed demo data into D1
npm run dev      # nodemon server.js
npm start        # node server.js

# client/
npm run dev      # Vite dev server
npm run build    # production build to dist/
npm run lint     # ESLint check
npm run preview  # preview production build
```

---

## Author

**Nishanth Konchada** — [@NISHANTH-KONCHADA](https://github.com/NISHANTH-KONCHADA)
