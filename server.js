require('dotenv').config();

const path = require('path');
const cookieParser = require('cookie-parser');
const express = require('express');
const multer = require('multer');

const { SAMPLE_STRIPS } = require('./src/sampleData');
const { getVisionConfig, analyzeMedicineStrip } = require('./lib/ai');
const { storeStripImage } = require('./lib/blobStorage');
const {
  hashPassword,
  verifyPassword,
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
  extractTokenFromRequest,
  verifyAuthToken,
  checkLoginRateLimit,
  recordFailedLogin,
  clearFailedLogins
} = require('./lib/auth');
const {
  registerSchema,
  loginSchema,
  profileUpdateSchema,
  cabinetCreateSchema,
  cabinetUpdateSchema,
  feedbackSchema,
  analyzeBodySchema,
  scansQuerySchema
} = require('./lib/validators');
const store = require('./lib/store');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const IS_VERCEL = Boolean(process.env.VERCEL);
const DAILY_AI_LIMIT = Math.max(1, Number(process.env.DAILY_AI_LIMIT) || 20);
const PUBLIC_DIR = path.join(__dirname, 'public');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload a JPG, PNG, or WebP photo (max 5 MB).'));
    }
  }
});

app.use(express.json({ limit: '8mb' }));
app.use(cookieParser());
app.use(express.static(PUBLIC_DIR));

function formatZodError(error) {
  const first = error?.issues?.[0];
  return first?.message || 'Invalid request input.';
}

async function getAuthenticatedUser(req) {
  const token = extractTokenFromRequest(req);
  if (!token) return null;
  const payload = verifyAuthToken(token);
  if (!payload?.sub) return null;
  return store.findUserById(payload.sub);
}

async function requireAuth(req, res, next) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ error: 'Please log in to continue.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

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

// Health check
app.get('/api/health', async (_req, res) => {
  await store.ensureDemoAccount();
  const vision = getVisionConfig();
  const storageMode = store.getStorageMode();
  res.json({
    ok: true,
    configured: vision.configured,
    provider: vision.provider,
    model: vision.model,
    storageMode,
    persistentDatabase: storageMode === 'mongodb',
    dailyLimit: DAILY_AI_LIMIT,
    environment: IS_VERCEL ? 'vercel' : 'local',
    timestamp: new Date().toISOString()
  });
});

// Public sample previews for landing demo
app.get('/api/samples', (_req, res) => {
  res.json({ samples: SAMPLE_STRIPS });
});

// Authentication routes
app.post('/api/auth/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await store.createUser({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      preferredLanguage: parsed.data.preferredLanguage
    });

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === 'EMAIL_EXISTS') {
      return res.status(409).json({ error: 'Email already in use. Please log in instead.' });
    }
    next(err);
  }
});

app.post('/api/auth/login', async (req, res, next) => {
  try {
    await store.ensureDemoAccount();
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const rateKey = `${req.ip || 'unknown'}:${parsed.data.email}`;
    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return res.status(429).json({
        error: `Too many login attempts. Please try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`
      });
    }

    const existing = await store.findUserByEmail(parsed.data.email);
    if (!existing) {
      recordFailedLogin(rateKey);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await verifyPassword(parsed.data.password, existing.passwordHash);
    if (!valid) {
      recordFailedLogin(rateKey);
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    clearFailedLogins(rateKey);
    const user = {
      id: String(existing._id || existing.id),
      name: existing.name,
      email: existing.email,
      preferredLanguage: existing.preferredLanguage || 'en',
      expiryAlertDays: Number(existing.expiryAlertDays || 60),
      createdAt: existing.createdAt
    };

    const token = signAuthToken(user);
    setAuthCookie(res, token);
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

app.post('/api/auth/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, async (req, res, next) => {
  try {
    const aiUsedToday = await store.countAiScansToday(req.user.id);
    res.json({
      user: req.user,
      aiUsedToday,
      dailyLimit: DAILY_AI_LIMIT
    });
  } catch (err) {
    next(err);
  }
});

// Profile / Settings
app.get('/api/profile', requireAuth, async (req, res, next) => {
  try {
    const aiUsedToday = await store.countAiScansToday(req.user.id);
    res.json({
      user: req.user,
      aiUsedToday,
      dailyLimit: DAILY_AI_LIMIT
    });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/profile', requireAuth, async (req, res, next) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const updated = await store.updateUserProfile(req.user.id, parsed.data);
    if (!updated) {
      return res.status(404).json({ error: 'User profile not found.' });
    }
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

// Core 7-step AI analysis endpoint
async function handleAnalyze(req, res) {
  try {
    const bodyCheck = analyzeBodySchema.safeParse(req.body || {});
    if (!bodyCheck.success) {
      return res.status(400).json({ error: formatZodError(bodyCheck.error) });
    }

    const { sampleKey, imageBase64, mimeType: bodyMime, familyMember, userNotes } = bodyCheck.data;

    // Sample strip demo run (still stored in the logged-in user's history so evaluators can test full flow)
    if (sampleKey && SAMPLE_STRIPS[sampleKey]) {
      const sample = SAMPLE_STRIPS[sampleKey];
      const { id: _id, sampleKey: _sk, savedToCabinet: _saved, ...rest } = sample;
      const savedSample = await store.createScan(req.user.id, {
        ...rest,
        source: 'sample',
        provider: 'sample',
        model: 'sample-verified',
        promptVersion: 'v2.1',
        languageUsed: req.user.preferredLanguage || 'en',
        needsRetake: false,
        familyMember: familyMember || 'Self',
        userNotes: userNotes || '',
        cabinetCheck: { interactionRisk: 'none', alerts: [], tailoredAdvice: '' }
      });
      const aiUsedToday = await store.countAiScansToday(req.user.id);
      return res.status(201).json({
        result: savedSample,
        scan: savedSample,
        aiUsedToday,
        dailyLimit: DAILY_AI_LIMIT
      });
    }

    // Step 2: Validate usage limit BEFORE making AI call
    const usedToday = await store.countAiScansToday(req.user.id);
    if (usedToday >= DAILY_AI_LIMIT) {
      return res.status(429).json({
        error: `Daily AI limit reached (${DAILY_AI_LIMIT} scans per day). Please try again tomorrow.`
      });
    }

    let buffer;
    let mimeType;

    if (req.file) {
      buffer = req.file.buffer;
      mimeType = req.file.mimetype;
    } else if (imageBase64) {
      const parsed = parseBase64Image(imageBase64, bodyMime || 'image/jpeg');
      buffer = parsed.buffer;
      mimeType = parsed.mimeType;
    } else {
      return res
        .status(400)
        .json({ error: 'Please capture or upload a medicine strip photo (JPG, PNG, or WebP).' });
    }

    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimes.includes(mimeType)) {
      return res
        .status(400)
        .json({ error: 'Unsupported image format. Please upload a JPG, PNG, or WebP photo.' });
    }

    if (!buffer || buffer.length === 0) {
      return res.status(400).json({ error: 'Uploaded image is empty.' });
    }
    if (buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image is too large (max 5 MB).' });
    }

    // Step 3: Prepare context from user's Medicine Cabinet
    const cabinetItems = await store.listCabinetItems(req.user.id, { status: 'active' });

    // Step 4 & 5: Run multi-step AI pipeline + Zod schema verification
    const analysis = await analyzeMedicineStrip({
      buffer,
      mimeType,
      user: req.user,
      cabinetItems,
      familyMember,
      userNotes
    });

    // Step 6: Store image + scan record
    const imageUrl = await storeStripImage(buffer, mimeType);
    const saved = await store.createScan(req.user.id, {
      ...analysis,
      imageUrl
    });

    const aiUsedToday = await store.countAiScansToday(req.user.id);
    return res.status(201).json({
      result: saved,
      scan: saved,
      aiUsedToday,
      dailyLimit: DAILY_AI_LIMIT
    });
  } catch (err) {
    console.error('[DawaCheck /api/scans/analyze error]', err);
    if (err.code === 'MISSING_API_KEY') {
      return res.status(503).json({
        error: err.message,
        code: 'MISSING_API_KEY'
      });
    }
    if (err.name === 'ZodError') {
      return res.status(502).json({
        error: 'The AI returned an unexpected format. Please try again with a clearer photo.'
      });
    }
    return res.status(502).json({
      error: 'Medicine strip analysis failed. Please try again in a moment.'
    });
  }
}

function uploadMiddleware(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}

app.post('/api/scans/analyze', requireAuth, uploadMiddleware, handleAnalyze);
app.post('/api/analyze', requireAuth, uploadMiddleware, handleAnalyze);

// Scan history & feedback (strictly user-scoped)
app.get('/api/scans', requireAuth, async (req, res, next) => {
  try {
    const parsed = scansQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const result = await store.listScans(req.user.id, parsed.data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.get('/api/scans/:id', requireAuth, async (req, res, next) => {
  try {
    const scan = await store.getScanById(req.params.id, req.user.id);
    if (!scan) {
      return res.status(404).json({ error: 'Scan record not found.' });
    }
    res.json({ scan });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/scans/:id', requireAuth, async (req, res, next) => {
  try {
    const removed = await store.deleteScan(req.params.id, req.user.id);
    if (!removed) {
      return res.status(404).json({ error: 'Scan record not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.post('/api/scans/:id/feedback', requireAuth, async (req, res, next) => {
  try {
    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const fb = await store.upsertFeedback({
      scanId: req.params.id,
      userId: req.user.id,
      wasCorrect: parsed.data.wasCorrect,
      comment: parsed.data.comment
    });
    if (!fb) {
      return res.status(404).json({ error: 'Scan record not found.' });
    }
    res.status(201).json({ feedback: fb });
  } catch (err) {
    next(err);
  }
});

// Main Entity CRUD: Family Medicine Cabinet (strictly user-scoped)
app.get('/api/cabinet', requireAuth, async (req, res, next) => {
  try {
    const items = await store.listCabinetItems(req.user.id, {
      q: typeof req.query.q === 'string' ? req.query.q : '',
      status: typeof req.query.status === 'string' ? req.query.status : 'all',
      familyMember: typeof req.query.familyMember === 'string' ? req.query.familyMember : 'all'
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

app.post('/api/cabinet', requireAuth, async (req, res, next) => {
  try {
    const parsed = cabinetCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const item = await store.createCabinetItem(req.user.id, parsed.data);
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

app.get('/api/cabinet/:id', requireAuth, async (req, res, next) => {
  try {
    const item = await store.getCabinetItemById(req.params.id, req.user.id);
    if (!item) {
      return res.status(404).json({ error: 'Cabinet medicine not found.' });
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/cabinet/:id', requireAuth, async (req, res, next) => {
  try {
    const parsed = cabinetUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    const updated = await store.updateCabinetItem(req.params.id, req.user.id, parsed.data);
    if (!updated) {
      return res.status(404).json({ error: 'Cabinet medicine not found.' });
    }
    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/cabinet/:id', requireAuth, async (req, res, next) => {
  try {
    const removed = await store.deleteCabinetItem(req.params.id, req.user.id);
    if (!removed) {
      return res.status(404).json({ error: 'Cabinet medicine not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Dashboard stats & insights (strictly user-scoped)
app.get('/api/stats', requireAuth, async (req, res, next) => {
  try {
    const stats = await store.getUserStats(req.user.id, DAILY_AI_LIMIT);
    res.json({ stats });
  } catch (err) {
    next(err);
  }
});

// Unknown API routes -> clean 404 JSON
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Clean SPA routes -> serve index.html
const SPA_ROUTES = [
  '/',
  '/login',
  '/register',
  '/scan',
  '/cabinet',
  '/history',
  '/dashboard',
  '/profile',
  '/privacy',
  '/scans/:id'
];

app.get(SPA_ROUTES, (_req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// Safe global error handler (never leaks stack traces)
app.use((err, _req, res, _next) => {
  console.error('[DawaCheck Server Error]', err);
  res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
});

if (require.main === module) {
  store.ensureDemoAccount().then(() => {
    app.listen(PORT, () => {
      const vision = getVisionConfig();
      const storageMode = store.getStorageMode();
      console.log(`DawaCheck AI Pharmacist server running at http://localhost:${PORT}`);
      console.log(`Storage mode: ${storageMode}`);
      if (vision.configured) {
        console.log(`AI Vision connected: ${vision.provider} (${vision.model})`);
      } else {
        console.log(
          'AI Vision API key not yet set in .env (live camera/upload scans require GEMINI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY).'
        );
      }
    });
  });
}

module.exports = app;
