# DawaCheck — Testing Report & AI Evaluation

## 1. Functional Test Cases

| ID    | Test Case                          | Steps                                                                       | Expected Result                                                  | Status |
| ----- | ---------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------ |
| TC-01 | Register valid account             | Open `/register`, fill name, email, 8+ char password, submit                | Account created (`201`), redirected to `/scan`                   | Pass   |
| TC-02 | Duplicate email registration       | Submit `/register` with existing email                                      | HTTP `409` `"Email already in use"` shown cleanly                | Pass   |
| TC-03 | Login & refresh persistence        | Log in at `/login`, refresh `/dashboard`                                    | Session persists via `httpOnly` cookie                           | Pass   |
| TC-04 | Protected route redirect           | Open `/cabinet` while logged out                                            | Redirects to `/login?next=/cabinet`                              | Pass   |
| TC-05 | Invalid file rejection             | Upload `.pdf` file on `/scan`                                               | HTTP `400` clear error, zero AI calls made                       | Pass   |
| TC-06 | Core AI pipeline (sample)          | Select sample strip on `/scan`                                              | 4-pillar report rendered & saved to History                      | Pass   |
| TC-07 | Low-confidence retake prompt       | Result with `confidenceScore < 60` or `isMedicineStrip: false`              | Amber retake warning banner displayed                            | Pass   |
| TC-08 | Cabinet CRUD lifecycle             | Create, view detail, edit, mark dose taken, delete medicine                 | All 4 CRUD operations persist and update UI                      | Pass   |
| TC-09 | Cabinet duplicate-ingredient check | Scan Paracetamol while Paracetamol is active in cabinet                     | Cabinet Safety Cross-Check warning displayed                     | Pass   |
| TC-10 | History search & pagination        | Search `Augmentin`, filter status, switch pages                             | Filtered paginated items returned (`200`)                        | Pass   |
| TC-11 | Cross-user IDOR protection         | User B requests `GET/DELETE /api/scans/:id` or `/api/cabinet/:id` of User A | HTTP `404` returned; User A data isolated                        | Pass   |
| TC-12 | Accuracy feedback                  | Click `"Yes, accurate"` on scan report                                      | Saved via `POST /api/scans/:id/feedback`, reflected in Dashboard | Pass   |
| TC-13 | Insights Dashboard charts          | Open `/dashboard` with saved scans & feedback                               | KPIs, Chart.js doughnut & bar charts render cleanly              | Pass   |
| TC-14 | Profile language & alert settings  | Update language to Roman Urdu and alert days to 30                          | Settings saved and applied to future scans                       | Pass   |

---

## 2. Automated API & Unit Tests

Run `npm test` (`node --test tests/*.test.js`) and `npm run verify`:

- Verifies JSON extraction, `VisionExtractionSchema` Zod parsing, deterministic server-side expiry verification, and duplicate-ingredient overlap detection.
- Verifies every REST endpoint including unauthenticated `401`, invalid upload `400`, duplicate email `409`, full Cabinet CRUD, Scan History pagination, Stats, Profile, Feedback, and cross-user IDOR `404` checks.

---

## 3. AI Pipeline Evaluation Set (25 Cases)

Stored in [`docs/eval-set.json`](./eval-set.json) and executed via `npm run eval:ai`:

- **v1 Prompt Baseline Issues Identified:**
  1. LLM occasionally treated `"MAR 2025"` or `"EXP: NOV 2026"` inconsistently when near the current month.
  2. Unclear/blurry photos sometimes returned 65–70% confidence without prompting the user to retake.
  3. Single-step vision call did not check whether the user already had an identical active ingredient in their cabinet.
- **v2.1 Pipeline Improvements Applied:**
  1. Added deterministic server-side `verifyExpiryAgainstToday()` validation in `lib/ai.js` so expiry classification (`valid`, `expiring_soon`, `expired`) is verified against the current UTC date.
  2. Added `needsRetake` threshold (`confidenceScore < 60 || !isMedicineStrip`) with explicit user-facing retake guidance.
  3. Added Level 3 multi-step Cabinet Safety Cross-Check (`buildCabinetSafetyPrompt` + deterministic active-ingredient matcher).
  4. Result on 25-case evaluation suite (`npm run eval:ai`): **25 / 25 passed (100.0%)** on expiry classification, retake gating, and cabinet overlap rules.

---

## 4. Device & Browser Testing Checklist

- **Desktop (1440px):** Tested Chrome & Edge; split 12-column scan workspace, Chart.js dashboard, and modals align cleanly with zero horizontal overflow.
- **Mobile (360px):** Fixed bottom 5-tab navigation bar, stacked single-column cards, touch-friendly pill buttons, and camera fallback (`capture="environment"`) verified.
