const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const DEFAULT_MODELS = {
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest'
};

function getVisionConfig() {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
  }
  const requestedProvider = (process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const anthropicKey = (process.env.ANTHROPIC_API_KEY || '').trim();
  const customModel = (process.env.AI_MODEL || '').trim();

  let provider = null;
  let apiKey = null;

  if (requestedProvider === 'gemini' && geminiKey) {
    provider = 'gemini';
    apiKey = geminiKey;
  } else if (requestedProvider === 'openai' && openaiKey) {
    provider = 'openai';
    apiKey = openaiKey;
  } else if (requestedProvider === 'anthropic' && anthropicKey) {
    provider = 'anthropic';
    apiKey = anthropicKey;
  } else if (requestedProvider === 'auto' || !requestedProvider) {
    if (geminiKey) {
      provider = 'gemini';
      apiKey = geminiKey;
    } else if (openaiKey) {
      provider = 'openai';
      apiKey = openaiKey;
    } else if (anthropicKey) {
      provider = 'anthropic';
      apiKey = anthropicKey;
    }
  } else {
    // Explicit provider chosen, check if key is missing
    provider = requestedProvider;
  }

  return {
    configured: Boolean(provider && apiKey),
    provider: provider || 'unconfigured',
    model: customModel || (provider && DEFAULT_MODELS[provider]) || null,
    apiKey
  };
}

function buildPharmacistPrompt(todayDateStr) {
  return `You are DawaCheck AI Pharmacist, a clinical visual verification assistant analyzing a photo of a medicine strip or blister pack.
Today's date is ${todayDateStr}.

Examine the provided image carefully and return ONLY a valid JSON object (no markdown fences, no extra prose) matching this exact schema:
{
  "isMedicineStrip": true,
  "medicineName": "Exact brand name & strength visible on strip (or 'Unidentified Medicine Strip' if illegible)",
  "genericComposition": "Active ingredients with strengths and manufacturer if visible, e.g. 'Amoxicillin 500 mg + Clavulanic Acid 125 mg · GlaxoSmithKline'",
  "batchCode": "Visible batch/lot code or 'UNREADABLE'",
  "mfgDate": "MMM YYYY or 'UNREADABLE'",
  "expDate": "MMM YYYY or 'UNREADABLE'",
  "category": "Short therapeutic class, e.g. 'Antibiotic', 'Pain & Fever', 'Antacid & Gastro', 'Antihistamine'",
  "purpose": "Plain-spoken 1-2 sentence explanation of what this medicine treats and key non-uses (e.g. does not treat viral colds).",
  "authenticity": {
    "status": "authentic | suspicious | fake | uncertain",
    "confidenceScore": 92,
    "badgeLabel": "2-3 word badge label, e.g. 'Authentic Strip', 'Check Packaging', 'Likely Counterfeit', 'Needs Closer Photo'",
    "pillLabel": "Short pill text, e.g. 'Verified Real', 'Caution', 'Suspected Fake', 'Unverified'",
    "summary": "Calm, specific 1-2 sentence explanation of the visual authenticity indicators observed on this strip.",
    "indicators": [
      "Indicator 1 observed in image (typography, spelling, ink sharpness)",
      "Indicator 2 observed in image (batch/expiry stamp alignment, foil embossing, barcode/QR/hologram)",
      "Indicator 3 observed in image (blister seal integrity or warning flags)"
    ]
  },
  "expiry": {
    "status": "valid | expiring_soon | expired | unreadable",
    "pillLabel": "Not Expired | Expiring Soon | Expired | Check Stamp",
    "formattedDate": "EXP: MMM YYYY (or 'EXP: NOT VISIBLE')",
    "timeframeText": "e.g. '10 months left', 'Expires this month', 'Expired 4 months ago', or 'Stamp unclear'",
    "note": "Clear safety & storage guidance based on the expiry status."
  },
  "dosage": {
    "population": "e.g. 'Adults' or 'Adults & Children 12+'",
    "instructions": "Plain-spoken standard dosing guidance (e.g. 'Take 1 tablet every 12 hours after a meal.'). Never invent unsafe doses if medicine is unidentified.",
    "scheduleTags": ["Morning", "Evening", "With Meal"],
    "maxDaily": "Uppercase short limit like 'MAX: 2 TABS / 24H' or 'CONSULT DOCTOR'",
    "warning": "Short 2-4 word safety note like 'Allergy check', 'Take with food', or 'Prescription only'"
  },
  "disclaimer": "1 concise sentence reminding the user to confirm prescription medicines or unclear stamps with a licensed pharmacist or doctor."
}

Rules:
1. If the photo is NOT a medicine strip/pack/bottle, set "isMedicineStrip": false, set "medicineName" to "Not a Medicine Strip", set authenticity.status to "uncertain", expiry.status to "unreadable", and explain clearly in "purpose" and "authenticity.summary" what is needed (a clear photo of the back/front of a medicine strip).
2. Be honest about visual limitations: if the batch code or expiry stamp is blurry, cropped, or occluded, set those fields to "UNREADABLE" / "uncertain" / "unreadable" rather than guessing.
3. For authenticity, check for genuine-looking pharmaceutical print quality, spelling accuracy, consistent batch/expiry dot-matrix or embossed stamping, manufacturer logos/holograms/barcodes, and blister seal quality. Flag misspellings, smudged ink, missing batch info, or tampered foil as "suspicious" or "fake".
4. Compare expDate strictly against today's date (${todayDateStr}) to determine "valid", "expiring_soon" (<= 60 days), or "expired".`;
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from AI Vision API.');
  }
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI Vision response did not contain valid JSON.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function normalizeResult(parsed, meta) {
  const batchCode = parsed.batchCode || 'UNREADABLE';
  const mfgDate = parsed.mfgDate || 'UNREADABLE';
  const expDate = parsed.expDate || 'UNREADABLE';

  const authStatus = ['authentic', 'suspicious', 'fake', 'uncertain'].includes(parsed?.authenticity?.status)
    ? parsed.authenticity.status
    : 'uncertain';

  const expiryStatus = ['valid', 'expiring_soon', 'expired', 'unreadable'].includes(parsed?.expiry?.status)
    ? parsed.expiry.status
    : 'unreadable';

  const batchParts = [];
  batchParts.push(`BATCH ${batchCode}`);
  if (mfgDate && mfgDate !== 'UNREADABLE') batchParts.push(`MFG ${mfgDate}`);
  batchParts.push(`EXP ${expDate}`);

  const defaultConfidence = authStatus === 'authentic' ? 92 : authStatus === 'suspicious' ? 54 : authStatus === 'fake' ? 18 : 42;
  const rawConfidence = Number(parsed?.authenticity?.confidenceScore);
  const confidenceScore = Number.isFinite(rawConfidence)
    ? Math.max(0, Math.min(100, Math.round(rawConfidence)))
    : defaultConfidence;

  return {
    id: `scan-${Date.now()}`,
    source: 'ai-vision',
    provider: meta.provider,
    model: meta.model,
    isMedicineStrip: parsed.isMedicineStrip !== false,
    medicineName: parsed.medicineName || 'Unidentified Medicine Strip',
    genericComposition: parsed.genericComposition || 'Composition not clearly visible on strip',
    batchCode,
    mfgDate,
    expDate,
    batchLine: batchParts.join(' · '),
    category: parsed.category || 'Medicine',
    purpose: parsed.purpose || 'Could not determine medicine purpose from this image.',
    authenticity: {
      status: authStatus,
      confidenceScore,
      badgeLabel: parsed?.authenticity?.badgeLabel || (authStatus === 'authentic' ? 'Authentic Strip' : authStatus === 'fake' ? 'Suspected Fake' : 'Check Packaging'),
      pillLabel: parsed?.authenticity?.pillLabel || (authStatus === 'authentic' ? 'Verified Real' : authStatus === 'fake' ? 'Suspected Fake' : 'Needs Check'),
      summary: parsed?.authenticity?.summary || 'Visual inspection completed.',
      indicators: Array.isArray(parsed?.authenticity?.indicators) ? parsed.authenticity.indicators.slice(0, 5) : []
    },
    expiry: {
      status: expiryStatus,
      pillLabel: parsed?.expiry?.pillLabel || (expiryStatus === 'valid' ? 'Not Expired' : expiryStatus === 'expired' ? 'Expired' : expiryStatus === 'expiring_soon' ? 'Expiring Soon' : 'Check Stamp'),
      formattedDate: parsed?.expiry?.formattedDate || `EXP: ${expDate}`,
      timeframeText: parsed?.expiry?.timeframeText || '',
      note: parsed?.expiry?.note || 'Verify the stamped expiry date directly on the blister foil before use.'
    },
    dosage: {
      population: parsed?.dosage?.population || 'Adults',
      instructions: parsed?.dosage?.instructions || 'Follow the dosing instructions prescribed by your doctor or printed on the pack.',
      scheduleTags: Array.isArray(parsed?.dosage?.scheduleTags) ? parsed.dosage.scheduleTags.slice(0, 4) : [],
      maxDaily: parsed?.dosage?.maxDaily || 'CHECK LABEL',
      warning: parsed?.dosage?.warning || 'Pharmacist check'
    },
    disclaimer: parsed.disclaimer || 'AI Pharmacist guidance supports safe household use. Confirm prescription medicines and unclear stamps with your doctor or pharmacist.',
    savedToCabinet: false,
    checkedAt: new Date().toISOString()
  };
}

async function callGemini({ apiKey, model, base64Data, mimeType, prompt }) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data
              }
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = payload?.error?.message || `Gemini API returned HTTP ${res.status}`;
    throw new Error(msg);
  }
  const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  return extractJsonObject(text);
}

async function callOpenAI({ apiKey, model, base64Data, mimeType, prompt }) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`,
                detail: 'high'
              }
            }
          ]
        }
      ]
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = payload?.error?.message || `OpenAI API returned HTTP ${res.status}`;
    throw new Error(msg);
  }
  const text = payload?.choices?.[0]?.message?.content || '';
  return extractJsonObject(text);
}

async function callAnthropic({ apiKey, model, base64Data, mimeType, prompt }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model,
      max_tokens: 1200,
      temperature: 0.2,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mimeType,
                data: base64Data
              }
            },
            { type: 'text', text: prompt }
          ]
        }
      ]
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = payload?.error?.message || `Anthropic API returned HTTP ${res.status}`;
    throw new Error(msg);
  }
  const text = (payload?.content || []).map((c) => c.text || '').join('');
  return extractJsonObject(text);
}

async function analyzeMedicineStrip({ buffer, mimeType }) {
  const config = getVisionConfig();
  if (!config.configured) {
    const err = new Error(
      'AI Vision API key is not configured in .env. Add GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY to .env and restart the server.'
    );
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const base64Data = buffer.toString('base64');
  const todayDateStr = new Date().toISOString().slice(0, 10);
  const prompt = buildPharmacistPrompt(todayDateStr);

  let parsed;
  if (config.provider === 'gemini') {
    parsed = await callGemini({ ...config, base64Data, mimeType, prompt });
  } else if (config.provider === 'openai') {
    parsed = await callOpenAI({ ...config, base64Data, mimeType, prompt });
  } else if (config.provider === 'anthropic') {
    parsed = await callAnthropic({ ...config, base64Data, mimeType, prompt });
  } else {
    throw new Error(`Unsupported AI_PROVIDER "${config.provider}". Use gemini, openai, anthropic, or auto.`);
  }

  return normalizeResult(parsed, config);
}

module.exports = {
  getVisionConfig,
  analyzeMedicineStrip
};
