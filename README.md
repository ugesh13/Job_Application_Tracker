# Momentum: job application tracker

**Live:** https://momentum-job-tracker.vercel.app (sign-in required: Google, GitHub or phone) · **[Try the demo without sign-in](https://momentum-job-tracker.vercel.app/demo)**

Momentum keeps every job application visible as a next action. You add the roles you applied to, move them through stages, and see where your search is stalling.

## Screenshots

| Kanban Board | Stage Timeline | Insights |
| :---: | :---: | :---: |
| ![Momentum Kanban board](docs/screenshots/kanban.jpg) | ![Momentum stage timeline](docs/screenshots/timeline.jpg) | ![Momentum insights](docs/screenshots/insights.jpg) |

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

## Try the demo without signing in

Open **https://momentum-job-tracker.vercel.app/demo** (or press **Try the demo, no sign-in** on the login page). No account is needed.

- It opens the full app with about a dozen sample applications across all five stages, so the stage timeline, Kanban board, Insights and the other pages have something to show.
- Drag a card to another stage on the Kanban board. Changes are saved in your browser (`localStorage`) and survive a reload. Nothing is sent to the server or the database, and no sign-in or new secret is involved.
- A banner reads "Demo mode. Data stays in your browser. Sign in to save." **Reset demo** restores the sample data.
- Cards can move between stages only; they cannot be reordered inside a column.
- The Career Intelligence screens are still concept mock-ups. In the demo they show fixed sample output (no AI model is called).
- Clearing site data, or using another browser or device, starts you from the sample data again.

How it works: when the URL starts with `/demo`, the API client sends requests to a small in-browser handler (`src/lib/demo/`) instead of the Express server. Real signed-in use is unchanged.

## AI use

Built with the AI tools **Replit**, **Lovable** and **Antigravity**, together with my own coding. Kanban drag-and-drop was built with Antigravity from my spec; I reviewed and tested it. The no-sign-in demo mode was written with Claude Code (Anthropic) at my request; I reviewed it and ran it in a browser.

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
