const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { VisionExtractionSchema, CabinetSafetySchema } = require('./validators');
const {
  PROMPT_VERSION,
  buildVisionPrompt,
  buildCabinetSafetyPrompt,
  STRICT_JSON_RETRY_SUFFIX
} = require('./prompts');

const DEFAULT_MODELS = {
  gemini: 'gemini-2.5-flash',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest'
};

function getVisionConfig() {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }

  const requestedProvider = (process.env.AI_PROVIDER || 'auto').trim().toLowerCase();
  const genericKey = (process.env.AI_API_KEY || '').trim();
  const geminiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  const openaiKey = (process.env.OPENAI_API_KEY || '').trim();
  const anthropicKey = (process.env.ANTHROPIC_API_KEY || '').trim();
  const customModel = (process.env.AI_MODEL || '').trim();

  let provider = null;
  let apiKey = null;

  if (requestedProvider === 'gemini') {
    provider = 'gemini';
    apiKey = genericKey || geminiKey;
  } else if (requestedProvider === 'openai') {
    provider = 'openai';
    apiKey = genericKey || openaiKey;
  } else if (requestedProvider === 'anthropic') {
    provider = 'anthropic';
    apiKey = genericKey || anthropicKey;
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
    } else if (genericKey) {
      if (genericKey.startsWith('sk-ant-')) {
        provider = 'anthropic';
      } else if (genericKey.startsWith('sk-')) {
        provider = 'openai';
      } else {
        provider = 'gemini';
      }
      apiKey = genericKey;
    }
  } else {
    provider = requestedProvider;
    apiKey = genericKey;
  }

  return {
    configured: Boolean(provider && apiKey),
    provider: provider || 'unconfigured',
    model: customModel || (provider && DEFAULT_MODELS[provider]) || null,
    apiKey
  };
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty response from AI provider.');
  }
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI response did not contain a JSON object.');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

async function callProvider({ provider, apiKey, model, prompt, imageBase64 = null, mimeType = null }) {
  const timeoutSignal = AbortSignal.timeout(25000);

  if (provider === 'gemini') {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const parts = [{ text: prompt }];
    if (imageBase64 && mimeType) {
      parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    }
    const res = await fetch(endpoint, {
      method: 'POST',
      signal: timeoutSignal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1200,
          responseMimeType: 'application/json'
        }
      })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload?.error?.message || `Gemini API returned HTTP ${res.status}`);
    }
    const text = payload?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    return extractJsonObject(text);
  }

  if (provider === 'openai') {
    const content =
      imageBase64 && mimeType
        ? [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: { url: `data:${mimeType};base64,${imageBase64}`, detail: 'high' }
            }
          ]
        : prompt;

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      signal: timeoutSignal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 1200,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content }]
      })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload?.error?.message || `OpenAI API returned HTTP ${res.status}`);
    }
    const text = payload?.choices?.[0]?.message?.content || '';
    return extractJsonObject(text);
  }

  if (provider === 'anthropic') {
    const content =
      imageBase64 && mimeType
        ? [
            {
              type: 'image',
              source: { type: 'base64', media_type: mimeType, data: imageBase64 }
            },
            { type: 'text', text: prompt }
          ]
        : [{ type: 'text', text: prompt }];

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: timeoutSignal,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model,
        max_tokens: 1200,
        temperature: 0.2,
        messages: [{ role: 'user', content }]
      })
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(payload?.error?.message || `Anthropic API returned HTTP ${res.status}`);
    }
    const text = (payload?.content || []).map((c) => c.text || '').join('');
    return extractJsonObject(text);
  }

  throw new Error(`Unsupported AI_PROVIDER "${provider}". Use gemini, openai, anthropic, or auto.`);
}

async function askModelForJSONWithRetry({ config, prompt, schema, imageBase64 = null, mimeType = null }) {
  try {
    const raw = await callProvider({ ...config, prompt, imageBase64, mimeType });
    return schema.parse(raw);
  } catch (firstErr) {
    // Retry once with a stricter instruction when JSON or schema validation fails (Table 12.4)
    const isNetworkOrAuth = /HTTP 401|HTTP 403|HTTP 429|API key|TimeoutError|abort/i.test(
      firstErr.message || ''
    );
    if (isNetworkOrAuth) {
      throw firstErr;
    }
    const rawRetry = await callProvider({
      ...config,
      prompt: `${prompt}${STRICT_JSON_RETRY_SUFFIX}`,
      imageBase64,
      mimeType
    });
    return schema.parse(rawRetry);
  }
}

function parseMonthYearDate(expStr) {
  if (!expStr || typeof expStr !== 'string') return null;
  const cleaned = expStr.trim().toUpperCase();
  if (cleaned === 'UNREADABLE' || cleaned === 'NOT VISIBLE') return null;
  const match = cleaned.match(/^(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)\s+(\d{4})$/);
  if (!match) return null;
  const months = {
    JAN: 0,
    FEB: 1,
    MAR: 2,
    APR: 3,
    MAY: 4,
    JUN: 5,
    JUL: 6,
    AUG: 7,
    SEP: 8,
    OCT: 9,
    NOV: 10,
    DEC: 11
  };
  const monthIdx = months[match[1]];
  const year = Number(match[2]);
  // Medicine strips stamped MMM YYYY are valid through the end of that stamped month.
  return new Date(Date.UTC(year, monthIdx + 1, 0, 23, 59, 59));
}

function verifyExpiryAgainstToday(expDateStr, aiExpiry, alertDays = 60, now = new Date()) {
  const parsedEndOfMonth = parseMonthYearDate(expDateStr);
  if (!parsedEndOfMonth) {
    return aiExpiry;
  }

  const diffMs = parsedEndOfMonth.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const monthsDiff = Math.round(Math.abs(diffDays) / 30);

  if (diffDays < 0) {
    return {
      ...aiExpiry,
      status: 'expired',
      pillLabel: 'Expired',
      formattedDate: `EXP: ${expDateStr.toUpperCase()}`,
      timeframeText:
        monthsDiff >= 1
          ? `Expired ${monthsDiff} month${monthsDiff === 1 ? '' : 's'} ago`
          : 'Expired recently',
      note: 'Do not take. Dispose safely and obtain a fresh medicine strip.'
    };
  }

  if (diffDays <= alertDays) {
    return {
      ...aiExpiry,
      status: 'expiring_soon',
      pillLabel: 'Expiring Soon',
      formattedDate: `EXP: ${expDateStr.toUpperCase()}`,
      timeframeText: diffDays <= 30 ? `${diffDays} days left` : `${monthsDiff || 1} month left`,
      note: aiExpiry.note || 'Expiring soon. Check blister foil carefully before use.'
    };
  }

  return {
    ...aiExpiry,
    status: 'valid',
    pillLabel: 'Not Expired',
    formattedDate: `EXP: ${expDateStr.toUpperCase()}`,
    timeframeText: monthsDiff >= 1 ? `${monthsDiff} months left` : `${diffDays} days left`
  };
}

function detectDeterministicCabinetOverlaps(scannedMedicine, cabinetItems = []) {
  const alerts = [];
  const activeItems = (cabinetItems || []).filter((item) => item.status === 'active');
  if (activeItems.length === 0) {
    return { interactionRisk: 'none', alerts: [], tailoredAdvice: '' };
  }

  const targetText = `${scannedMedicine.medicineName} ${scannedMedicine.genericComposition}`.toLowerCase();
  const commonActives = [
    'paracetamol',
    'acetaminophen',
    'ibuprofen',
    'amoxicillin',
    'azithromycin',
    'pantoprazole',
    'omeprazole',
    'cetirizine',
    'diclofenac',
    'metformin'
  ];

  for (const item of activeItems) {
    const itemText = `${item.medicineName} ${item.genericComposition}`.toLowerCase();
    for (const active of commonActives) {
      if (targetText.includes(active) && itemText.includes(active)) {
        alerts.push(
          `Duplicate active ingredient (${active}) with "${item.medicineName}" in ${item.familyMember || 'Self'}'s cabinet.`
        );
        break;
      }
    }
  }

  return {
    interactionRisk: alerts.length > 0 ? 'caution' : 'none',
    alerts: alerts.slice(0, 4),
    tailoredAdvice:
      alerts.length > 0
        ? 'Avoid taking two medicines with the same active ingredient together without pharmacist confirmation.'
        : 'No duplicate active ingredients detected against your active cabinet medicines.'
  };
}

function normalizePipelineOutput(parsed, cabinetCheck, meta, context) {
  const batchCode = parsed.batchCode || 'UNREADABLE';
  const mfgDate = parsed.mfgDate || 'UNREADABLE';
  const expDate = parsed.expDate || 'UNREADABLE';

  const batchParts = [`BATCH ${batchCode}`];
  if (mfgDate && mfgDate !== 'UNREADABLE') batchParts.push(`MFG ${mfgDate}`);
  batchParts.push(`EXP ${expDate}`);

  const confidenceScore = Math.max(0, Math.min(100, Math.round(parsed.authenticity.confidenceScore)));
  const needsRetake = !parsed.isMedicineStrip || confidenceScore < 60;
  const verifiedExpiry = verifyExpiryAgainstToday(expDate, parsed.expiry, context.expiryAlertDays || 60);

  return {
    source: 'ai-vision',
    provider: meta.provider,
    model: meta.model,
    promptVersion: PROMPT_VERSION,
    languageUsed: context.language || 'en',
    isMedicineStrip: parsed.isMedicineStrip,
    needsRetake,
    medicineName: parsed.medicineName,
    genericComposition: parsed.genericComposition,
    batchCode,
    mfgDate,
    expDate,
    batchLine: batchParts.join(' · '),
    category: parsed.category,
    purpose: parsed.purpose,
    authenticity: {
      ...parsed.authenticity,
      confidenceScore
    },
    expiry: verifiedExpiry,
    dosage: {
      ...parsed.dosage,
      scheduleTags: (parsed.dosage.scheduleTags || []).slice(0, 4)
    },
    cabinetCheck,
    disclaimer:
      parsed.disclaimer ||
      'Not medical advice. Confirm prescription medicines and unclear stamps with a licensed doctor or pharmacist.',
    familyMember: context.familyMember || 'Self',
    userNotes: context.userNotes || '',
    aiLatencyMs: meta.latencyMs
  };
}

/**
 * 7-step / Level 3 AI pipeline:
 * Step 4a: Vision Extraction + Authenticity inspection (validated with Zod + 1x retry).
 * Step 4b: History-aware Medicine Cabinet cross-check (multi-step chain when cabinet has items).
 * Step 5: Deterministic server-side expiry verification + confidence < 60% retake flag.
 */
async function analyzeMedicineStrip({
  buffer,
  mimeType,
  user,
  cabinetItems = [],
  familyMember = 'Self',
  userNotes = ''
}) {
  const config = getVisionConfig();
  if (!config.configured) {
    const err = new Error(
      'AI Vision API key is not configured. Add GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY (or AI_API_KEY) to .env and restart the server.'
    );
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const startedAt = Date.now();
  const base64Data = buffer.toString('base64');
  const todayDateStr = new Date().toISOString().slice(0, 10);
  const language = user?.preferredLanguage === 'ur' ? 'ur' : 'en';

  // Step 4a: Vision model extraction & verification
  const visionPrompt = buildVisionPrompt({ todayDateStr, language, userNotes });
  const visionResult = await askModelForJSONWithRetry({
    config,
    prompt: visionPrompt,
    schema: VisionExtractionSchema,
    imageBase64: base64Data,
    mimeType
  });

  // Step 4b: Multi-step Cabinet Safety Cross-Check (Level 3 history/context enrichment)
  let cabinetCheck = detectDeterministicCabinetOverlaps(visionResult, cabinetItems);
  const activeCabinet = (cabinetItems || []).filter((c) => c.status === 'active');

  if (visionResult.isMedicineStrip && activeCabinet.length > 0) {
    try {
      const safetyPrompt = buildCabinetSafetyPrompt({
        medicineName: visionResult.medicineName,
        genericComposition: visionResult.genericComposition,
        category: visionResult.category,
        cabinetMedicines: activeCabinet,
        language
      });
      const aiSafety = await askModelForJSONWithRetry({
        config,
        prompt: safetyPrompt,
        schema: CabinetSafetySchema
      });
      const mergedAlerts = Array.from(new Set([...cabinetCheck.alerts, ...(aiSafety.alerts || [])])).slice(
        0,
        4
      );
      const riskRank = { none: 0, caution: 1, high: 2 };
      const finalRisk =
        riskRank[aiSafety.interactionRisk] > riskRank[cabinetCheck.interactionRisk]
          ? aiSafety.interactionRisk
          : cabinetCheck.interactionRisk;
      cabinetCheck = {
        interactionRisk: finalRisk,
        alerts: mergedAlerts,
        tailoredAdvice: aiSafety.tailoredAdvice || cabinetCheck.tailoredAdvice
      };
    } catch (_safetyErr) {
      // Keep deterministic overlap check if secondary AI safety call fails
    }
  }

  const latencyMs = Date.now() - startedAt;
  return normalizePipelineOutput(
    visionResult,
    cabinetCheck,
    { provider: config.provider, model: config.model, latencyMs },
    { language, expiryAlertDays: user?.expiryAlertDays || 60, familyMember, userNotes }
  );
}

module.exports = {
  getVisionConfig,
  extractJsonObject,
  parseMonthYearDate,
  verifyExpiryAgainstToday,
  detectDeterministicCabinetOverlaps,
  analyzeMedicineStrip
};
