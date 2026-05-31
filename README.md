<div align="center">

<br />

```
████████╗██╗    ██╗██╗███╗   ██╗███╗   ███╗██╗███╗   ██╗██████╗
╚══██╔══╝██║    ██║██║████╗  ██║████╗ ████║██║████╗  ██║██╔══██╗
   ██║   ██║ █╗ ██║██║██╔██╗ ██║██╔████╔██║██║██╔██╗ ██║██║  ██║
   ██║   ██║███╗██║██║██║╚██╗██║██║╚██╔╝██║██║██║╚██╗██║██║  ██║
   ██║   ╚███╔███╔╝██║██║ ╚████║██║ ╚═╝ ██║██║██║ ╚████║██████╔╝
   ╚═╝    ╚══╝╚══╝ ╚═╝╚═╝  ╚═══╝╚═╝     ╚═╝╚═╝╚═╝  ╚═══╝╚═════╝
```

### *Your Evolving Digital Twin — powered by AI*

<br />

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Electron](https://img.shields.io/badge/Electron-29-47848F?style=flat-square&logo=electron&logoColor=white)](https://electronjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![NVIDIA NIM](https://img.shields.io/badge/NVIDIA_NIM-Mistral_675B-76B900?style=flat-square&logo=nvidia&logoColor=white)](https://build.nvidia.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)

<br />

> **TwinMind** turns your journal entries, goals, decisions, and reflections into a living AI model of yourself — built on real evidence, not invented data. It learns your personality, detects blind spots, simulates future scenarios, and has actual conversations with you.

<br />

</div>

---

## ✦ What is TwinMind?

Most productivity tools track what you do. TwinMind tracks **who you are** — and shows you patterns you can't see yourself.

Every memory you log — a journal entry, a goal, a decision, a reflection — is analyzed across 8 personality dimensions, scored for emotional tone and importance, and woven into a continuously-evolving psychological profile. The AI doesn't make things up. Every insight, blind spot, and pattern is grounded in your actual words.

---

## ✦ Features

### 🧠 Digital Twin Profile
- **8-dimension personality map** — analytical vs. impulsive, optimism, risk tolerance, social tendency, consistency, curiosity, discipline, creativity — each scored with confidence levels and evidence counts
- **Motivation drivers** — what actually pushes you, backed by memory evidence
- **Behavior patterns** — recurring themes extracted from months of entries
- Live radar chart visualization + gradient trait cards

### 💬 Twin Chat
- Talk to an AI advisor that knows your memories, personality, and goals
- Powered by NVIDIA Mistral 675B — gives real, direct advice, not generic responses
- Session-based (ephemeral) with a clear warning before you leave

### 🔮 Future & Past Simulators
- **Future Simulator** — describe a scenario, get a probability-weighted outcome based on your patterns
- **Past Simulator** — replay a past period and see what the AI would have predicted

### ⚡ Live Dashboard Pulse
- 28-day activity heatmap colored by emotional tone
- Writing streak tracker
- Mood label derived from your last 5 memory entries (Energized, Focused, Stressed, Reflective…)
- Active goal progress bars
- AI-generated insights

### 👁 Blind Spot Detection
- 9 algorithmic detectors (overcommitment, novelty bias, fear-driven inaction, procrastination loop, comparison trap, and more)
- **AI validation layer** — detected spots are sent to NVIDIA for confirmation; only genuinely-supported blind spots are shown
- Resolve spots and track relapses

### 📊 Weekly Digest
- AI-written weekly reflection from your actual entries
- Mood summary, avg emotional tone, active themes
- **AI personal recommendation** for the coming week
- Key win (highest-importance memory of the week)
- Memory breakdown by type with progress bars

### 🗺 Knowledge Graph
- D3-powered interactive graph of your goals, memories, and connections
- Auto-build from your memory library
- Add manual nodes and edges

### 🎯 Goals Tracker
- Log goals with target dates
- Add progress updates with percentage tracking
- Goals feed directly into digest and dashboard insights

### 📅 Memory Timeline
- All memories with semantic vector search
- Filter by type, sort by date or importance
- Auto-generated life timeline with milestones, habit shifts, and growth moments

---

## ✦ Tech Stack

| Layer | Technology |
|---|---|
| **Desktop shell** | Electron 29 + electron-vite |
| **Frontend** | React 18, TypeScript 5, Tailwind CSS 3, Framer Motion |
| **Database (desktop)** | sql.js (SQLite compiled to WASM) |
| **Database (web)** | sql.js + IndexedDB via custom persistence layer |
| **Database (cloud sync)** | Supabase (PostgreSQL, optional) or Cloudflare D1 (SQLite on the edge, free) |
| **AI inference** | NVIDIA NIM — Mistral-7B-Instruct-v0.3 via `integrate.api.nvidia.com` |
| **Embeddings / search** | In-memory TF-IDF semantic search (EmbeddingService) |
| **Graphs** | D3.js force-directed layout |
| **Build (web)** | Vite — outputs to `dist-web/` for Vercel |
| **Routing** | React Router v6 |
| **State** | Zustand |

---

## ✦ Getting Started

### Prerequisites
- **Node.js 18+**
- **npm 9+**
- A free [NVIDIA NIM API key](https://build.nvidia.com/) (needed for AI features — twin chat, insights, blind spot validation, digest)

### Run locally (Electron desktop app)

```bash
# 1. Clone the repo
git clone https://github.com/UrMacroGuy/TwinMind.git
cd TwinMind

# 2. Install dependencies
npm install

# 3. Start the desktop app (hot-reload)
npm run dev
```

On first launch, go to **Settings → AI** and paste your NVIDIA API key. All memories are stored locally in a SQLite database on your machine.

### Run locally (web / browser)

```bash
# Build the web bundle
npm run build:web

# Preview it locally
npm run preview:web
```

Or spin up a dev server for the renderer only:

```bash
npm run dev:web
```

---

## ✦ Deploying to Vercel

### 1. Fork or use the repo directly

Make sure your code is on GitHub. The branch to deploy from is **`public-main`**.

### 2. Import on Vercel

Go to [vercel.com](https://vercel.com) → **Add New Project** → select this repository.

### 3. Set build settings

| Setting | Value |
|---|---|
| Framework Preset | `Vite` |
| Build Command | `npm run build:web` |
| Output Directory | `dist-web` |
| Install Command | `npm install` |

### 4. Set environment variables

Do not put NVIDIA API keys in `VITE_*` variables. Vite exposes those values in browser bundles. Add AI keys from the app UI instead.

Optional — choose one persistence backend for cross-device sync:

**Option A — Cloudflare Workers + D1 (free, recommended):**
```
VITE_CF_WORKER_URL=https://twinmind-api.your-subdomain.workers.dev
```

**Option B — Supabase (PostgreSQL):**
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

### 5. Deploy

Click **Deploy**. Every push to `public-main` triggers an automatic redeploy.

---

---

## ✦ Free Persistent Backend (Cloudflare Workers + D1)

If you want cross-device memory sync **without paying for Supabase**, TwinMind includes a ready-made Cloudflare Worker that stores everything in Cloudflare D1 (free-tier SQLite on the edge).

**Free tier includes:** 100k requests/day · 5 GB D1 storage · 25M row reads/day — more than enough for personal use.

### Deploy in 5 steps

**1. Install Wrangler (Cloudflare's CLI)**
```bash
npm install -g wrangler
wrangler login
```

**2. Create the D1 database**
```bash
wrangler d1 create twinmind-db
# Copy the database_id printed in the output
```

**3. Paste the ID into `wrangler.toml`**
```toml
[[d1_databases]]
binding      = "DB"
database_name = "twinmind-db"
database_id  = "PASTE_YOUR_D1_DATABASE_ID_HERE"   # ← replace this
```

**4. Create the schema + deploy the worker**
```bash
wrangler d1 execute twinmind-db --file=cloudflare/d1-schema.sql
wrangler deploy cloudflare/worker.ts
```

The CLI will print your worker URL, e.g. `https://twinmind-api.your-name.workers.dev`.

**5. Set the Vercel environment variable**
```
VITE_CF_WORKER_URL=https://twinmind-api.your-name.workers.dev
```

That's it. TwinMind will automatically sync all memories, projects, twin profile, and knowledge graph to Cloudflare D1 on every write. On first load it bootstraps from the remote DB into the local sql.js cache for instant reads.

---

## ✦ Data & Privacy

| Mode | Where data lives | Persists across |
|---|---|---|
| **Electron (desktop)** | Local SQLite file on disk | Forever, on that machine |
| **Web — no backend** | Browser IndexedDB (sql.js) | Page reloads ✓, clearing browser data ✗ |
| **Web — Cloudflare D1** | Cloudflare SQLite on the edge (free) | All devices, forever |
| **Web — with Supabase** | Supabase PostgreSQL (your own project) | All devices, forever |

> **Your NVIDIA API key never leaves your device in desktop mode.** It is stored encrypted using the OS keychain (Electron safeStorage). In web/Vercel mode it lives in `localStorage`.

---

## ✦ Project Structure

```
TwinMind/
├── cloudflare/
│   ├── worker.ts          # Cloudflare Worker — REST API for all data endpoints
│   └── d1-schema.sql      # D1 database schema (run once with wrangler)
├── wrangler.toml          # Cloudflare Wrangler config (D1 binding, worker name)
├── src/
│   ├── backend/               # All business logic (runs in Electron main OR browser)
│   │   ├── agents/
│   │   │   └── TwinAgent.ts   # Chat, simulations, debate — NVIDIA calls
│   │   ├── database/          # sql.js schema + connection
│   │   ├── repositories/      # Memory, Twin, Project, Timeline CRUD
│   │   └── services/
│   │       ├── AIAnalyzer.ts          # NVIDIA NIM wrapper — insights, blind spots, digest
│   │       ├── BlindSpotDetector.ts   # 9 algorithmic detectors + AI validation
│   │       ├── ContentAnalyzer.ts     # Emotion + importance scoring
│   │       ├── DigestService.ts       # Weekly digest builder
│   │       ├── EmbeddingService.ts    # TF-IDF semantic search
│   │       ├── GraphBuilder.ts        # Knowledge graph construction
│   │       ├── InferenceEngine.ts     # Twin profile recompute pipeline
│   │       └── PersonalityEngine.ts   # 8-trait personality analysis
│   ├── main/                  # Electron main process + IPC handlers
│   ├── preload/               # Electron context bridge (window.api)
│   ├── renderer/              # React app
│   │   └── src/
│   │       ├── components/    # Reusable UI components
│   │       ├── lib/
│   │       │   ├── webApi.ts        # Full API impl for web (sql.js + IndexedDB)
│   │       │   ├── supabaseApi.ts   # Full API impl for Supabase web
│   │       │   ├── cloudflareApi.ts # Full API impl for Cloudflare Workers + D1
│   │       │   ├── browserDb.ts     # IndexedDB persistence
│   │       │   └── dedup.ts         # Insight/blind-spot deduplication
│   │       ├── pages/         # One folder per route
│   │       └── store/         # Zustand stores
│   └── shared/
│       ├── constants/         # Shared constants (NVIDIA URL, trait labels…)
│       └── types/             # All TypeScript interfaces
├── build:web    → dist-web/   # Static site for Vercel
└── npm run dev  → Electron hot-reload
```

---

## ✦ Available Scripts

```bash
npm run dev          # Electron app with hot-reload
npm run build        # Build Electron distributable
npm run build:web    # Build web-only bundle → dist-web/
npm run preview:web  # Preview built web bundle locally
npm run typecheck    # TypeScript check (Electron)
npm run typecheck:web # TypeScript check (web)
npm run lint         # ESLint
```

---

## ✦ Roadmap

- [ ] Memory import from Notion, Apple Notes, Obsidian
- [ ] Voice input for memories
- [ ] Mobile web PWA support
- [ ] Weekly email digest
- [ ] Collaborative twin (share insights with a coach or friend)
- [ ] Export twin profile as PDF

---

## ✦ License

MIT — free to use, modify, and deploy.

---

<div align="center">

**Built with curiosity, TypeScript, and a belief that self-knowledge is the highest leverage.**

*Star the repo if TwinMind helps you understand yourself better.*

</div>
