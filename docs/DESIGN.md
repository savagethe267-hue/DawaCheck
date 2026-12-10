# DawaCheck — System Design Document

## 1. User Stories & Acceptance Criteria

### US-01: Register & Log In

As a family caregiver, I want to register and log in securely so that my household medicine scans and cabinet stay private.

- **Acceptance Criteria:**
  - Accepts name (2+ chars), valid email, and password (8+ chars); rejects duplicate email with HTTP 409.
  - Passwords hashed with `bcryptjs` (cost 10).
  - Protected pages (`/scan`, `/cabinet`, `/history`, `/dashboard`, `/profile`) redirect unauthenticated visitors to `/login`.
  - Session persists across page refreshes via signed `httpOnly` cookie.

### US-02: Verify a Medicine Strip Photo

As a patient or caregiver, I want to photograph or upload a medicine strip so I know what it is for, whether it looks authentic, its expiry status, and its recommended dose.

- **Acceptance Criteria:**
  - Accepts JPG, PNG, and WebP up to 5 MB; rejects PDFs/non-images with a clear error before any AI call.
  - Compresses images in browser to max 1280 px wide.
  - Enforces per-user daily AI quota (20/day) before calling the AI provider.
  - Displays loading progress, 4-pillar report, confidence meter, and `"Not medical advice"` disclaimer.
  - Flags `confidenceScore < 60` or non-medicine photos with a clear retake prompt.
  - Saves scan to database history.

### US-03: Family Medicine Cabinet CRUD & Overlap Check

As a caregiver, I want to manage medicines in a Family Medicine Cabinet so I can track schedules and detect duplicate active ingredients when scanning new strips.

- **Acceptance Criteria:**
  - Create, list, view detail, edit, mark dose taken, and delete cabinet entries.
  - Every API request checks `userId` ownership; accessing another user's ID returns 404.
  - Scanning a strip automatically cross-checks active cabinet items for duplicate ingredients.

### US-04: Searchable, Paginated Scan History & Feedback

As a returning user, I want to search, filter, paginate, and rate my past scans so I can verify earlier purchases.

- **Acceptance Criteria:**
  - Supports search query (`q`), status filter, category filter, and pagination (`page`, `limit`).
  - `"Was this correct?"` buttons save user feedback (`POST /api/scans/:id/feedback`).

### US-05: Insights Dashboard & Profile Preferences

As a user, I want to view safety trends and configure my preferred AI language (English / Urdu) and expiry alert threshold.

- **Acceptance Criteria:**
  - Dashboard renders total scans, active cabinet count, daily AI quota, feedback accuracy, Chart.js doughnut & weekly bar charts, and expiry alerts.
  - Profile page updates name, preferred language (`en` / `ur`), and expiry warning days (`30`/`60`/`90`).

---

## 2. Wireframes (Mobile-First 360px & Desktop)

- **Mobile (360px):** Single-column layout, compact sticky header (`DawaCheck`, theme toggle, logout), full-width scanner dropzone & 4-pillar cards stacked vertically, fixed 5-tab bottom navigation bar (`Scan`, `Cabinet`, `History`, `Insights`, `Profile`).
- **Desktop (>= 1024px):** 12-column max-width (`max-w-6xl`) workspace with top horizontal nav bar; split 5/7 column scanner-and-report workspace; 3-column grids for Cabinet and History; 2-column Chart.js analytics row on Dashboard.

---

## 3. Architecture Diagram

```mermaid
flowchart LR
  B["User Browser (Phone 360px / Laptop)\nHTML + Tailwind + Vanilla JS + Chart.js"] -->|HTTPS + httpOnly JWT Cookie| S["Node.js / Express Backend (Vercel Serverless)\nAuth, Zod Validation, Rate Limit, 7-Step AI Pipeline"]
  S -->|Mongoose Cached Connection| DB["MongoDB Atlas\n(users, cabinetitems, scans, feedback)"]
  S -->|Provider-Isolated lib/ai.js| AI["AI Vision Provider\n(Gemini / OpenAI / Anthropic)"]
  S -->|Image Persistence| ST["Vercel Blob / Compressed Data URL"]
```

---

## 4. Database Schema

| Collection     | Key Fields                                                                                                                                                                                                                                                                      | Relationships & Indexes                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `users`        | `_id`, `name`, `email` (unique), `passwordHash`, `preferredLanguage`, `expiryAlertDays`, `createdAt`                                                                                                                                                                            | Has many `cabinetItems`, `scans`, `feedback`                                                    |
| `cabinetitems` | `_id`, `userId`, `medicineName`, `genericComposition`, `familyMember`, `category`, `dosageSchedule`, `frequencyPerDay`, `expDate`, `notes`, `status`, `linkedScanId`, `lastTakenAt`, `createdAt`                                                                                | Belongs to `users`; index `{ userId: 1, createdAt: -1 }`                                        |
| `scans`        | `_id`, `userId`, `familyMember`, `source`, `provider`, `model`, `promptVersion`, `isMedicineStrip`, `needsRetake`, `medicineName`, `genericComposition`, `batchCode`, `mfgDate`, `expDate`, `authenticity{}`, `expiry{}`, `dosage{}`, `cabinetCheck{}`, `imageUrl`, `createdAt` | Belongs to `users`; indexes `{ userId: 1, createdAt: -1 }`, `{ userId: 1, 'expiry.status': 1 }` |
| `feedbacks`    | `_id`, `scanId`, `userId`, `wasCorrect`, `comment`, `createdAt`                                                                                                                                                                                                                 | Unique index `{ scanId: 1, userId: 1 }`                                                         |

---

## 5. API Design

| Method           | Endpoint                  | Purpose                                | Auth   |
| ---------------- | ------------------------- | -------------------------------------- | ------ |
| GET              | `/api/health`             | Check AI & DB status                   | Public |
| GET              | `/api/samples`            | Public landing sample strips           | Public |
| POST             | `/api/auth/register`      | Register user (Zod + bcrypt)           | Public |
| POST             | `/api/auth/login`         | Login user (rate limit + JWT cookie)   | Public |
| POST             | `/api/auth/logout`        | Clear auth cookie                      | Public |
| GET              | `/api/auth/me`            | Current user & daily quota             | User   |
| GET/PATCH        | `/api/profile`            | View or update profile preferences     | User   |
| POST             | `/api/scans/analyze`      | 7-step AI strip verification pipeline  | User   |
| GET              | `/api/scans`              | Paginated, searchable scan history     | User   |
| GET/DELETE       | `/api/scans/:id`          | View or delete one owned scan          | User   |
| POST             | `/api/scans/:id/feedback` | Submit accuracy feedback               | User   |
| GET/POST         | `/api/cabinet`            | List or create cabinet medicine        | User   |
| GET/PATCH/DELETE | `/api/cabinet/:id`        | Read, update, log dose, or delete item | User   |
| GET              | `/api/stats`              | Dashboard metrics & chart datasets     | User   |
