require('dotenv').config();

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const express = require('express');
const multer = require('multer');
const { SAMPLE_STRIPS } = require('./src/sampleData');
const { getChecks, saveCheck, deleteCheck } = require('./src/storage');
const { getVisionConfig, analyzeMedicineStrip } = require('./src/visionService');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!IS_VERCEL && !fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported image format. Please upload a JPG, PNG, or WebP photo.'));
    }
  }
});

app.use(express.json({ limit: '15mb' }));
if (!IS_VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}
app.use(express.static(PUBLIC_DIR));

function getAdminPin() {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: true });
  }
  return String(process.env.ADMIN_PIN || '7857').trim();
}

function isValidAdminPin(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  const expected = getAdminPin();
  const a = Buffer.from(candidate.trim(), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAdminPin(req, res, next) {
  const pin = req.get('x-admin-pin');
  if (!isValidAdminPin(pin)) {
    return res.status(401).json({
      error: 'Admin PIN required to modify saved history.',
      code: 'ADMIN_UNAUTHORIZED'
    });
  }
  next();
}

app.post('/api/admin/verify', (req, res) => {
  const pin = req.get('x-admin-pin') || req.body?.pin || '';
  if (!isValidAdminPin(String(pin))) {
    return res.status(401).json({ error: 'Incorrect Admin PIN.' });
  }
  res.json({ ok: true });
});

app.get('/api/health', (_req, res) => {
  const vision = getVisionConfig();
  res.json({
    ok: true,
    configured: vision.configured,
    provider: vision.provider,
    model: vision.model,
    environment: IS_VERCEL ? 'vercel' : 'local',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/samples', (_req, res) => {
  res.json({ samples: SAMPLE_STRIPS });
});

function summarizeCheck(item) {
  const isExpired = item?.expiry?.status === 'expired';
  const authStatus = item?.authenticity?.status;
  let verificationStatus = 'Authentic';
  let verificationTone = 'success';

  if (isExpired) {
    verificationStatus = 'Expired';
    verificationTone = 'danger';
  } else if (authStatus === 'fake') {
    verificationStatus = 'Suspected Fake';
    verificationTone = 'danger';
  } else if (authStatus === 'suspicious' || authStatus === 'uncertain') {
    verificationStatus = item?.authenticity?.pillLabel || 'Needs Check';
    verificationTone = 'warning';
  } else if (item?.expiry?.status === 'expiring_soon') {
    verificationStatus = 'Expiring Soon';
    verificationTone = 'warning';
  }

  return {
    id: item.id,
    medicineName: item.medicineName,
    category: item.category || 'Medicine',
    verificationStatus,
    verificationTone,
    checkedAt: item.checkedAt || null,
    locked: true
  };
}

app.get('/api/checks', (req, res) => {
  const checks = getChecks();
  const unlocked = isValidAdminPin(req.get('x-admin-pin'));
  if (unlocked) {
    return res.json({
      adminUnlocked: true,
      checks: checks.map((item) => ({ ...item, locked: false }))
    });
  }
  res.json({
    adminUnlocked: false,
    checks: checks.map(summarizeCheck)
  });
});

app.post('/api/checks', requireAdminPin, (req, res) => {
  const payload = req.body;
  if (!payload || !payload.medicineName) {
    return res.status(400).json({ error: 'Valid medicine verification result is required.' });
  }
  const saved = saveCheck({
    ...payload,
    scope: 'admin',
    savedToCabinet: true
  });
  res.status(201).json({ check: saved, checks: getChecks() });
});

app.delete('/api/checks/:id', requireAdminPin, (req, res) => {
  const removed = deleteCheck(req.params.id);
  if (!removed) {
    return res.status(404).json({ error: 'Check record not found.' });
  }
  res.json({ ok: true, checks: getChecks() });
});

function parseBase64Image(dataUrlOrBase64, fallbackMime = 'image/jpeg') {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrlOrBase64);
  if (match) {
    return {
      mimeType: match[1],
      buffer: Buffer.from(match[2], 'base64')
    };
  }
  return {
    mimeType: fallbackMime,
    buffer: Buffer.from(dataUrlOrBase64, 'base64')
  };
}

function persistUploadedImage(buffer, mimeType) {
  if (IS_VERCEL) {
    return `data:${mimeType};base64,${buffer.toString('base64')}`;
  }
  const extMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif'
  };
  const ext = extMap[mimeType] || 'jpg';
  const filename = `strip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(filePath, buffer);
  return `/uploads/${filename}`;
}

app.post('/api/analyze', (req, res, next) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}, async (req, res) => {
  try {
    const sampleKey = req.body?.sampleKey;
    if (sampleKey && SAMPLE_STRIPS[sampleKey]) {
      return res.json({ result: SAMPLE_STRIPS[sampleKey] });
    }

    let buffer;
    let mimeType;

    if (req.file) {
      buffer = req.file.buffer;
      mimeType = req.file.mimetype;
    } else if (req.body && req.body.imageBase64) {
      const parsed = parseBase64Image(req.body.imageBase64, req.body.mimeType || 'image/jpeg');
      buffer = parsed.buffer;
      mimeType = parsed.mimeType;
    } else {
      return res.status(400).json({ error: 'Please capture or upload a medicine strip image.' });
    }

    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'Uploaded image is empty.' });
    }

    const analysis = await analyzeMedicineStrip({ buffer, mimeType });
    const imageUrl = persistUploadedImage(buffer, mimeType);
    const result = {
      ...analysis,
      scope: 'visitor',
      imageUrl
    };

    res.json({ result });
  } catch (err) {
    console.error('[DawaCheck /api/analyze error]', err);
    if (err.code === 'MISSING_API_KEY') {
      return res.status(503).json({
        error: err.message,
        code: 'MISSING_API_KEY'
      });
    }
    res.status(500).json({
      error: err.message || 'Failed to analyze the medicine strip image.'
    });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    const vision = getVisionConfig();
    console.log(`DawaCheck AI Pharmacist server running at http://localhost:${PORT}`);
    if (vision.configured) {
      console.log(`AI Vision connected: ${vision.provider} (${vision.model})`);
    } else {
      console.log('AI Vision API key not yet set in .env (live camera/upload scans require GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY).');
    }
  });
}

module.exports = app;
