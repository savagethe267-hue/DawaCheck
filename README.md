# DawaCheck — AI Pharmacist Strip Scanner

Full-stack Node.js + Express web application for verifying medicine strips using live camera capture, image upload, and an AI Vision API (Google Gemini, OpenAI, or Anthropic).

## Features

- **Camera & Image Upload**: Live browser webcam capture (`Take Strip Photo`) with environment camera toggle and alignment guide, file upload (`Upload Image`), drag-and-drop, and clipboard paste (`Ctrl+V`).
- **4-Pillar AI Pharmacist Verification**:
  1. **What it is for**: Plain-spoken therapeutic purpose and non-uses.
  2. **Real or fake**: Visual authenticity indicators (typography, batch/expiry stamping, hologram/foil seal, blister alignment).
  3. **Expiry status**: Checks stamped `EXP` date against the current date (`Not Expired`, `Expiring Soon`, `Expired`, or `Check Stamp`).
  4. **Correct dose**: Recommended adult/patient dose, daily maximum, and safety warning.
- **Family Medicine Cabinet**: Persists scanned and saved medicine strips in `data/checks.json`.
- **Light & Dark Clinical Clarity Theme**: Built from `stitch_dawacheck_ai_pharmacist/dawacheck_design_system.md`.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` with an AI Vision API key (either Gemini, OpenAI, or Anthropic):
   ```env
   PORT=3000
   AI_PROVIDER=auto
   GEMINI_API_KEY=your_key_here
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deploy to Vercel

1. Push this repository to GitHub (`.env` is ignored via `.gitignore`).
2. Import the repository in [Vercel](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` (or `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`)
   - `AI_PROVIDER=auto`
   - `ADMIN_PIN` (optional, defaults to `7857`)
4. Deploy — Vercel serves `public/` statically and routes `/api/*` through `api/index.js`.
