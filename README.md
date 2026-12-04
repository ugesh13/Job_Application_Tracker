# Momentum: job application tracker

**Live:** https://momentum-job-tracker.vercel.app (sign-in required: Google, GitHub or phone)

Momentum keeps every job application visible as a next action. You add the roles you applied to, move them through stages, and see where your search is stalling.

## What works

| Feature | Where |
|---|---|
| Add, edit and delete applications, stored in Postgres per user | Home |
| **Stage timeline** (Wishlist, Applied, Interview, Offer, Closed) | Home → Stage Timeline |
| **Kanban board**: one column per stage; drag cards between stages (mouse, touch, or keyboard) or use the modal stage buttons. Cards are not reorderable inside a column and positions are not saved. | Home → Kanban Board |
| Insights: response rate, pipeline by stage, weekly activity | /insights |
| Saved job alerts (create and list) | /alerts |
| Profile, skills and projects | /settings |
| Sign-in with Firebase (Google, GitHub, phone) | /login |

## What is not built

The **Career Intelligence** screens (Career Digital Twin, Career Time Machine, Reverse Job Search, job-description "truth layer", recruiter simulation) and the 3D career object on the home page are **concept mock-ups**. They show sample output; they are not working features. Treat them as a design exploration, not as functionality.

Also not built yet:
- A guest or demo mode, so the app currently needs a sign-in

## AI use

Built with the AI tools **Replit**, **Lovable** and **Antigravity**, together with my own coding. Kanban drag-and-drop was built with Antigravity from my spec; I reviewed and tested it.

---

## 🛠️ Architecture & Tech Stack

- **Monorepo Architecture**: pnpm workspaces
- **Frontend**: React 18, Vite, Three.js, TailwindCSS, Lucide Icons, Framer Motion
- **Backend API Server**: Node.js, Express, Pino Logger, TypeScript
- **Database & ORM**: Neon Serverless PostgreSQL, Drizzle ORM
- **Authentication**: Firebase Authentication (Google & GitHub OAuth)
- **Contract & Codegen**: OpenAPI 3.0, Orval, Zod, React Query

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v20+ or v24 recommended)
- pnpm (`npm install -g pnpm`)

### 2. Installation
```bash
git clone https://github.com/ugesh13/Job_Application_Tracker.git
cd Job_Application_Tracker
pnpm install
```

### 3. Environment Configuration
Copy `.env.example` to `.env.local` and add your database and Firebase credentials:
```bash
cp .env.example .env.local
```

### 4. Database Setup
Push schema migrations to your Neon database:
```bash
pnpm --filter @workspace/db run push
```

### 5. Start Development Servers
Start the backend API server (port 5000):
```bash
pnpm --filter @workspace/api-server run dev
```

Start the frontend client (port 5173):
```bash
pnpm --filter @workspace/momentum-job-tracker run dev
```

Visit **http://localhost:5173** to launch Momentum.

---

## 📄 License
MIT License
