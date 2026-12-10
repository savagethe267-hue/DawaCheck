# DawaCheck — AI Pharmacist Strip Scanner

**One-line pitch:** For patients, caregivers, and families checking household blister packs, **DawaCheck** is an AI-powered full-stack Node.js web app that verifies medicine strips for purpose, visual authenticity, expiry status, and safe dosage while cross-checking your Family Medicine Cabinet.

> **Live Vercel URL:** Deploy to Vercel and add your production `.vercel.app` link here after connecting MongoDB Atlas & your AI Vision key.  
> **Medical Notice:** **Not medical advice.** DawaCheck is an informational verification aid; always confirm prescription medicines with a licensed doctor or pharmacist.

---

## Evaluator Test Account (Pre-seeded Sample Data)

- **Email:** `demo@dawacheck.app`
- **Password:** `DawaCheck@2026`
- _(Or click **"Try Demo Account"** / **"Fill Evaluator Test Account"** on the login page, or register a brand-new account.)_

---

## Problem, Target Users & Key Features

- **Problem & Target Users:** Caregivers and everyday patients frequently face unreadable `EXP` stamps, unknown leftover strips, duplicate active ingredients across family members, and suspected counterfeit packaging.
- **Authentication & Privacy:** Registration, login, logout (`bcryptjs` cost 10, `httpOnly` JWT cookie), strict per-user data isolation (`404` on cross-user access), and a dedicated **Safety & Privacy** page (`/privacy`).
- **7-Step Level 3 AI Pipeline:**
  1. **Input:** Camera capture, upload, drag-and-drop, paste (`Ctrl+V`), or sample strips + family member tag.
  2. **Validate:** Auth check, Zod schema validation, file type (`JPG/PNG/WebP`, max `5 MB`), and per-user daily AI quota (`20/day`).
  3. **Prepare:** Browser-side image compression (`max 1280 px`) + active Family Cabinet context enrichment.
  4. **AI Model:** Provider-isolated [`lib/ai.js`](./lib/ai.js) + versioned prompts in [`lib/prompts.js`](./lib/prompts.js) (`v2.1`) supporting Google Gemini, OpenAI, and Anthropic, plus a secondary Cabinet Safety cross-check.
  5. **Verify:** Zod schema enforcement (`1x` strict retry on bad JSON), deterministic server-side expiry calculation, and low-confidence (`< 60%`) retake prompt.
  6. **Store:** Persistent storage in MongoDB Atlas (via cached serverless Mongoose in [`lib/db.js`](./lib/db.js)) and Vercel Blob / compressed data URLs.
  7. **Present:** 4-pillar report UI, cabinet overlap alerts, `"Save to Cabinet"`, and `"Was this correct?"` feedback.
- **Family Medicine Cabinet (Full CRUD):** Create, list, view details, update schedules, log doses taken, and delete household medicines (`/cabinet`).
- **Searchable, Paginated History:** Filter scans by keyword, authenticity/expiry status, and category (`/history`).
- **Insights Dashboard:** KPI cards, Chart.js Doughnut & 7-Day Activity Bar charts, and expiry alerts (`/dashboard`).
- **Profile & Preferences:** Edit display name, English / Roman Urdu AI guidance language, and expiry alert threshold (`/profile`).

---

## Tech Stack & Architecture

- **Frontend:** Responsive HTML5, Tailwind CSS, Vanilla JS SPA router, Chart.js (`public/`)
- **Backend:** Node.js + Express (`server.js`, `api/index.js`), Zod validation, `bcryptjs`, `jsonwebtoken`, `multer` v2
- **Database:** MongoDB Atlas with Mongoose (`lib/db.js`, `models/`) + automatic local JSON fallback when `MONGODB_URI` is unset locally
- **AI Providers:** Google Gemini, OpenAI, or Anthropic isolated in `lib/ai.js`

```mermaid
flowchart LR
  User["Browser (360px Mobile / Laptop)"] -->|HTTPS + Cookie| API["Express API (Vercel Serverless)"]
  API --> DB["MongoDB Atlas (Cached Mongoose)"]
  API --> AI["AI Vision + Safety Chain (lib/ai.js)"]
  API --> Blob["Vercel Blob / Compressed Data URL"]
```

---

## How the AI Works & Evaluation

- Prompts live in [`lib/prompts.js`](./lib/prompts.js) (`PROMPT_VERSION = "v2.1"`).
- Provider calls live exclusively in [`lib/ai.js`](./lib/ai.js).
- Evaluation dataset ([`docs/eval-set.json`](./docs/eval-set.json)) tests 25 scenarios (valid, expired, expiring soon, blurry/low-confidence, non-medicine, and duplicate-ingredient cabinet overlaps): **25 / 25 passed (100%)** via `npm run eval:ai`.

---

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and add your keys:
   ```env
   PORT=3000
   MONGODB_URI=your_mongodb_atlas_uri
   AUTH_SECRET=your_random_32_char_secret
   AI_PROVIDER=auto
   GEMINI_API_KEY=your_key_here
   ```
3. Start the server:
   ```bash
   npm run dev
   ```
4. Run tests, AI evaluation, and linter:
   ```bash
   npm test
   npm run eval:ai
   npm run lint
   ```

---

## Documentation & Credits

- [`docs/DESIGN.md`](./docs/DESIGN.md) — User stories, wireframes, architecture, DB schema, API table
- [`docs/TESTING_AND_AI_EVAL.md`](./docs/TESTING_AND_AI_EVAL.md) — Functional test cases, API tests, AI evaluation
- [`docs/PROPOSAL_AND_REPORT.md`](./docs/PROPOSAL_AND_REPORT.md) — Proposal, Idea Quality Test (`15/16`), report outline, and AI-tool declaration
- **Libraries & Assets:** Express, Mongoose, Zod, bcryptjs, jsonwebtoken, Multer, Tailwind CSS, Chart.js, Google Fonts (`Nunito`, `Lato`, `Source Code Pro`, `Material Symbols Outlined`), and design system from `stitch_dawacheck_ai_pharmacist/dawacheck_design_system.md`.
