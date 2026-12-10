# DawaCheck — Project Proposal, Report & AI-Tool Declaration

## Part A: Project Proposal Summary (Appendix A)

- **Project Title & One-Line Pitch:**
  For patients, caregivers, and families who struggle to read tiny medicine blister stamps or spot expired/counterfeit strips, **DawaCheck** is an AI-powered full-stack web app that verifies a medicine strip photo across four clinical pillars (purpose, authenticity, expiry, dosage) and cross-checks it against the user's Family Medicine Cabinet. Unlike generic chatbots, it stores structured household history, enforces server-side expiry validation, flags duplicate active ingredients, and supports English & Roman Urdu guidance.
- **Target User Persona:**
  _Fatima, 34, caring for elderly parents at home on an Android phone (Urdu/English speaker)._ Frustrations: tiny dot-matrix `EXP` dates on foil blisters, forgetting which strip treats what, and worrying about duplicate painkillers or counterfeit pharmacy packs.
- **Existing Alternatives & Gap:**
  1. _Manual reading / magnifying glass_ — slow, error-prone, no authenticity or duplicate-ingredient check.
  2. _Asking ChatGPT_ — unstructured wall of text, no persistent Family Cabinet history, no automatic cross-check against stored household medicines, no per-user quota/dashboard.
  3. _Generic pill identifier apps_ — US-centric pill imprint databases that fail on South Asian foil blister strips.
- **Main User Flow:**
  1. Register/log in -> 2. Select family member -> 3. Capture/upload medicine strip photo -> 4. Browser compresses image (`<= 1280px`) -> 5. Node.js 7-step AI pipeline validates, extracts JSON, verifies expiry, and cross-checks Family Cabinet -> 6. User reviews 4-pillar report & submits accuracy feedback -> 7. User saves medicine to Cabinet & tracks alerts on Dashboard.
- **AI Depth Targeted:** **Level 3 — Engineered** (multi-step Vision + Cabinet Safety chain, Zod schema validation with retry, deterministic expiry check, history-aware alerts, 25-case evaluation set).
- **MoSCoW Scope:**
  - _Must Have:_ Auth (register/login/logout), per-user isolation, 7-step AI strip verification, persistent DB, Family Cabinet CRUD, History search/pagination, Dashboard charts, Profile settings, live Vercel deployment.
  - _Should Have:_ Roman Urdu output mode, `"Was this correct?"` feedback loop, duplicate-ingredient cabinet cross-check, low-confidence retake warning.
  - _Could Have:_ Mobile PWA install prompt, pharmacist pharmacy-locator export.
  - _Won't Have (now):_ Native mobile app, automated prescription ordering.

### Idea Quality Test Score (15 / 16)

| #         | Criterion             | Score       | Justification                                                            |
| --------- | --------------------- | ----------- | ------------------------------------------------------------------------ |
| 1         | Real user             | 2           | Everyday families & caregivers managing household blister packs          |
| 2         | Real, frequent pain   | 2           | Weekly/daily checks for fever, antibiotics, and elderly family meds      |
| 3         | AI is essential       | 2           | Vision extraction + authenticity & safety check cannot work without AI   |
| 4         | More than one AI call | 2           | Step 1 Vision extraction + Step 2 Cabinet Safety cross-check + Zod retry |
| 5         | Data and memory       | 2           | Stores Scans, Feedback, and Family Cabinet in MongoDB Atlas              |
| 6         | Actionable output     | 2           | Clear safe/expired/retake decision, schedule tags, and cabinet alerts    |
| 7         | Feasible              | 2           | Node.js + Express + MongoDB Atlas + Gemini/OpenAI/Anthropic on Vercel    |
| 8         | Differentiated        | 1           | Tailored to blister strips, cabinet overlap alerts, and EN/Urdu          |
| **Total** |                       | **15 / 16** |                                                                          |

---

## Part B: Final Project Report Outline (Section 16.2)

1. **Introduction:** Household medication safety problem, objectives, target users, MoSCoW scope.
2. **Background & Related Work:** Comparison of manual checks, generic LLMs, and US pill databases vs DawaCheck.
3. **Requirements:** User stories, functional requirements (Auth, AI pipeline, Cabinet CRUD, History, Dashboard, Profile), non-functional requirements (360px responsive, bcrypt, IDOR safety, rate limits).
4. **System Design:** Express + Vercel serverless architecture, Mongoose schema (`users`, `cabinetitems`, `scans`, `feedbacks`), REST API design, 7-step AI pipeline.
5. **Implementation:** Provider-isolated `lib/ai.js`, versioned `lib/prompts.js` (`v2.1`), `lib/db.js` cached serverless connection, Zod schemas in `lib/validators.js`, browser image compression (`1280px`).
6. **Testing & Evaluation:** Automated `node:test` API/unit suite, 14 functional test cases, 25-case AI pipeline evaluation (`100%` deterministic gate pass).
7. **Deployment:** Vercel `vercel.json` SPA + `/api/*` rewrites, MongoDB Atlas `0.0.0.0/0` network setup, environment variables.
8. **Conclusion & Future Work:** Honest limitations (visual packaging checks cannot perform chemical lab assay; always confirm with a pharmacist), next steps (barcode/GS1 lookup, dose push reminders).

---

## Part C: Academic Integrity & AI-Tool Usage Declaration (Section 19)

- **AI Coding Assistants Used:** Used as a development productivity aid for scaffolding Express/Mongoose routes, Zod validation schemas, Tailwind UI components, unit tests, and documentation structure.
- **Verification & Understanding:** All code has been reviewed, tested via automated suites (`npm test`, `npm run eval:ai`, `npm run lint`), and verified locally. The author can explain and modify every module (`server.js`, `lib/ai.js`, `lib/auth.js`, `lib/store.js`, `public/app.js`).
- **Clinical Disclaimer:** All sample medicine strips are standard educational examples; DawaCheck explicitly displays `"Not medical advice"` across the interface.
