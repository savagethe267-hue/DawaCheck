const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB, isDatabaseConfigured } = require('./db');
const { hashPassword } = require('./auth');
const User = require('../models/User');
const CabinetItem = require('../models/CabinetItem');
const Scan = require('../models/Scan');
const Feedback = require('../models/Feedback');
const { SAMPLE_STRIPS } = require('../src/sampleData');

const LOCAL_DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'dawacheck-data')
  : path.join(__dirname, '..', 'data');
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, 'local-db.json');

const DEMO_USER_EMAIL = 'demo@dawacheck.app';
const DEMO_USER_PASS = 'DawaCheck@2026';

let demoSeedPromise = null;

function getStorageMode() {
  return isDatabaseConfigured() ? 'mongodb' : 'local-json';
}

function readLocalDb() {
  if (!fs.existsSync(LOCAL_DATA_DIR)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_DB_FILE)) {
    const empty = { users: [], cabinetItems: [], scans: [], feedback: [] };
    fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  try {
    const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      cabinetItems: Array.isArray(parsed.cabinetItems) ? parsed.cabinetItems : [],
      scans: Array.isArray(parsed.scans) ? parsed.scans : [],
      feedback: Array.isArray(parsed.feedback) ? parsed.feedback : []
    };
  } catch (_err) {
    return { users: [], cabinetItems: [], scans: [], feedback: [] };
  }
}

function writeLocalDb(db) {
  if (!fs.existsSync(LOCAL_DATA_DIR)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function makeId() {
  return crypto.randomBytes(12).toString('hex');
}

function serializeUser(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: String(obj._id || obj.id),
    name: obj.name,
    email: obj.email,
    preferredLanguage: obj.preferredLanguage || 'en',
    expiryAlertDays: Number(obj.expiryAlertDays || 60),
    createdAt: obj.createdAt
  };
}

function serializeDoc(doc) {
  if (!doc) return null;
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  const id = String(obj._id || obj.id);
  const userId = String(obj.userId);
  delete obj._id;
  delete obj.__v;
  return { ...obj, id, userId };
}

function isValidObjectIdIfMongo(id) {
  if (!isDatabaseConfigured()) return Boolean(id && typeof id === 'string');
  return mongoose.Types.ObjectId.isValid(id);
}

async function createUser({ name, email, passwordHash, preferredLanguage = 'en' }) {
  const normalizedEmail = email.trim().toLowerCase();

  if (isDatabaseConfigured()) {
    await connectDB();
    try {
      const created = await User.create({
        name,
        email: normalizedEmail,
        passwordHash,
        preferredLanguage
      });
      return serializeUser(created);
    } catch (err) {
      if (err && err.code === 11000) {
        const dup = new Error('Email is already registered.');
        dup.code = 'EMAIL_EXISTS';
        throw dup;
      }
      throw err;
    }
  }

  const db = readLocalDb();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    const dup = new Error('Email is already registered.');
    dup.code = 'EMAIL_EXISTS';
    throw dup;
  }
  const now = new Date().toISOString();
  const user = {
    id: makeId(),
    name,
    email: normalizedEmail,
    passwordHash,
    preferredLanguage,
    expiryAlertDays: 60,
    createdAt: now,
    updatedAt: now
  };
  db.users.push(user);
  writeLocalDb(db);
  return serializeUser(user);
}

async function findUserByEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();
  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await User.findOne({ email: normalizedEmail }).lean();
    if (!doc) return null;
    return { ...doc, id: String(doc._id) };
  }
  const db = readLocalDb();
  return db.users.find((u) => u.email === normalizedEmail) || null;
}

async function findUserById(userId) {
  if (!isValidObjectIdIfMongo(userId)) return null;
  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await User.findById(userId).lean();
    return serializeUser(doc);
  }
  const db = readLocalDb();
  const user = db.users.find((u) => u.id === String(userId));
  return serializeUser(user);
}

async function updateUserProfile(userId, updates) {
  if (!isValidObjectIdIfMongo(userId)) return null;
  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await User.findByIdAndUpdate(
      userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    return serializeUser(doc);
  }
  const db = readLocalDb();
  const idx = db.users.findIndex((u) => u.id === String(userId));
  if (idx === -1) return null;
  db.users[idx] = { ...db.users[idx], ...updates, updatedAt: new Date().toISOString() };
  writeLocalDb(db);
  return serializeUser(db.users[idx]);
}

async function listCabinetItems(userId, { q = '', status = 'all', familyMember = 'all' } = {}) {
  const queryLower = q.trim().toLowerCase();

  let items;
  if (isDatabaseConfigured()) {
    await connectDB();
    const filter = { userId };
    if (status && status !== 'all') filter.status = status;
    if (familyMember && familyMember !== 'all') filter.familyMember = familyMember;
    const docs = await CabinetItem.find(filter).sort({ createdAt: -1 }).lean();
    items = docs.map(serializeDoc);
  } else {
    const db = readLocalDb();
    items = db.cabinetItems
      .filter((item) => item.userId === String(userId))
      .filter((item) => (!status || status === 'all' ? true : item.status === status))
      .filter((item) => (!familyMember || familyMember === 'all' ? true : item.familyMember === familyMember))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(serializeDoc);
  }

  if (queryLower) {
    items = items.filter((item) =>
      `${item.medicineName} ${item.genericComposition} ${item.familyMember} ${item.category}`
        .toLowerCase()
        .includes(queryLower)
    );
  }
  return items;
}

async function getCabinetItemById(id, userId) {
  if (!isValidObjectIdIfMongo(id)) return null;
  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await CabinetItem.findOne({ _id: id, userId }).lean();
    return serializeDoc(doc);
  }
  const db = readLocalDb();
  const doc = db.cabinetItems.find((item) => item.id === String(id) && item.userId === String(userId));
  return serializeDoc(doc);
}

async function createCabinetItem(userId, payload) {
  if (isDatabaseConfigured()) {
    await connectDB();
    const created = await CabinetItem.create({ ...payload, userId });
    return serializeDoc(created);
  }
  const db = readLocalDb();
  const now = new Date().toISOString();
  const item = {
    id: makeId(),
    userId: String(userId),
    medicineName: payload.medicineName,
    genericComposition: payload.genericComposition || '',
    familyMember: payload.familyMember || 'Self',
    category: payload.category || 'Medicine',
    dosageSchedule: payload.dosageSchedule || '',
    frequencyPerDay: payload.frequencyPerDay || 1,
    expDate: payload.expDate || 'UNREADABLE',
    notes: payload.notes || '',
    status: payload.status || 'active',
    linkedScanId: payload.linkedScanId || null,
    lastTakenAt: null,
    createdAt: now,
    updatedAt: now
  };
  db.cabinetItems.unshift(item);
  writeLocalDb(db);
  return serializeDoc(item);
}

async function updateCabinetItem(id, userId, payload) {
  if (!isValidObjectIdIfMongo(id)) return null;
  const updates = { ...payload };
  if (updates.markTaken) {
    updates.lastTakenAt = new Date().toISOString();
  }
  delete updates.markTaken;

  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await CabinetItem.findOneAndUpdate(
      { _id: id, userId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    return serializeDoc(doc);
  }

  const db = readLocalDb();
  const idx = db.cabinetItems.findIndex((item) => item.id === String(id) && item.userId === String(userId));
  if (idx === -1) return null;
  db.cabinetItems[idx] = { ...db.cabinetItems[idx], ...updates, updatedAt: new Date().toISOString() };
  writeLocalDb(db);
  return serializeDoc(db.cabinetItems[idx]);
}

async function deleteCabinetItem(id, userId) {
  if (!isValidObjectIdIfMongo(id)) return false;
  if (isDatabaseConfigured()) {
    await connectDB();
    const res = await CabinetItem.deleteOne({ _id: id, userId });
    return res.deletedCount > 0;
  }
  const db = readLocalDb();
  const next = db.cabinetItems.filter((item) => !(item.id === String(id) && item.userId === String(userId)));
  if (next.length === db.cabinetItems.length) return false;
  db.cabinetItems = next;
  writeLocalDb(db);
  return true;
}

async function countAiScansToday(userId) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  if (isDatabaseConfigured()) {
    await connectDB();
    return Scan.countDocuments({
      userId,
      source: 'ai-vision',
      createdAt: { $gte: startOfDay }
    });
  }
  const db = readLocalDb();
  return db.scans.filter(
    (s) => s.userId === String(userId) && s.source === 'ai-vision' && new Date(s.createdAt) >= startOfDay
  ).length;
}

async function createScan(userId, scanData) {
  if (isDatabaseConfigured()) {
    await connectDB();
    const created = await Scan.create({ ...scanData, userId });
    return serializeDoc(created);
  }
  const db = readLocalDb();
  const now = scanData.createdAt || new Date().toISOString();
  const entry = {
    ...scanData,
    id: makeId(),
    userId: String(userId),
    createdAt: now,
    updatedAt: now
  };
  db.scans.unshift(entry);
  writeLocalDb(db);
  return serializeDoc(entry);
}

async function attachFeedbackToScans(userId, scans) {
  if (!scans.length) return scans;
  const scanIds = scans.map((s) => s.id);
  let feedbackList;

  if (isDatabaseConfigured()) {
    await connectDB();
    feedbackList = await Feedback.find({
      userId,
      scanId: { $in: scanIds }
    }).lean();
  } else {
    const db = readLocalDb();
    feedbackList = db.feedback.filter(
      (f) => f.userId === String(userId) && scanIds.includes(String(f.scanId))
    );
  }

  const fbMap = new Map();
  feedbackList.forEach((f) => {
    fbMap.set(String(f.scanId), {
      wasCorrect: f.wasCorrect,
      comment: f.comment || '',
      updatedAt: f.updatedAt || f.createdAt
    });
  });

  return scans.map((s) => ({
    ...s,
    feedback: fbMap.get(s.id) || null
  }));
}

async function listScans(userId, { q = '', status = 'all', category = 'all', page = 1, limit = 6 } = {}) {
  const queryLower = q.trim().toLowerCase();
  let allUserScans;

  if (isDatabaseConfigured()) {
    await connectDB();
    const docs = await Scan.find({ userId }).sort({ createdAt: -1 }).lean();
    allUserScans = docs.map(serializeDoc);
  } else {
    const db = readLocalDb();
    allUserScans = db.scans
      .filter((s) => s.userId === String(userId))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(serializeDoc);
  }

  let filtered = allUserScans;
  if (queryLower) {
    filtered = filtered.filter((s) =>
      `${s.medicineName} ${s.genericComposition} ${s.batchCode} ${s.category} ${s.familyMember || ''}`
        .toLowerCase()
        .includes(queryLower)
    );
  }
  if (status && status !== 'all') {
    if (status === 'expired' || status === 'expiring_soon') {
      filtered = filtered.filter((s) => s.expiry?.status === status);
    } else {
      filtered = filtered.filter((s) => s.authenticity?.status === status);
    }
  }
  if (category && category !== 'all') {
    filtered = filtered.filter((s) => (s.category || '').toLowerCase() === category.toLowerCase());
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const offset = (safePage - 1) * limit;
  const pageItems = filtered.slice(offset, offset + limit);
  const items = await attachFeedbackToScans(userId, pageItems);

  return {
    items,
    total,
    page: safePage,
    limit,
    totalPages
  };
}

async function getScanById(id, userId) {
  if (!isValidObjectIdIfMongo(id)) return null;
  let scan;
  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await Scan.findOne({ _id: id, userId }).lean();
    scan = serializeDoc(doc);
  } else {
    const db = readLocalDb();
    const doc = db.scans.find((s) => s.id === String(id) && s.userId === String(userId));
    scan = serializeDoc(doc);
  }
  if (!scan) return null;
  const [withFeedback] = await attachFeedbackToScans(userId, [scan]);
  return withFeedback;
}

async function deleteScan(id, userId) {
  if (!isValidObjectIdIfMongo(id)) return false;
  if (isDatabaseConfigured()) {
    await connectDB();
    const res = await Scan.deleteOne({ _id: id, userId });
    if (res.deletedCount > 0) {
      await Feedback.deleteMany({ scanId: id, userId });
      return true;
    }
    return false;
  }
  const db = readLocalDb();
  const next = db.scans.filter((s) => !(s.id === String(id) && s.userId === String(userId)));
  if (next.length === db.scans.length) return false;
  db.scans = next;
  db.feedback = db.feedback.filter((f) => !(String(f.scanId) === String(id) && f.userId === String(userId)));
  writeLocalDb(db);
  return true;
}

async function upsertFeedback({ scanId, userId, wasCorrect, comment = '' }) {
  if (!isValidObjectIdIfMongo(scanId)) return null;
  const ownedScan = await getScanById(scanId, userId);
  if (!ownedScan) return null;

  if (isDatabaseConfigured()) {
    await connectDB();
    const doc = await Feedback.findOneAndUpdate(
      { scanId, userId },
      { $set: { wasCorrect, comment } },
      { upsert: true, new: true, runValidators: true }
    ).lean();
    return serializeDoc(doc);
  }

  const db = readLocalDb();
  const now = new Date().toISOString();
  const idx = db.feedback.findIndex(
    (f) => String(f.scanId) === String(scanId) && f.userId === String(userId)
  );
  if (idx >= 0) {
    db.feedback[idx] = { ...db.feedback[idx], wasCorrect, comment, updatedAt: now };
    writeLocalDb(db);
    return serializeDoc(db.feedback[idx]);
  }
  const entry = {
    id: makeId(),
    scanId: String(scanId),
    userId: String(userId),
    wasCorrect,
    comment,
    createdAt: now,
    updatedAt: now
  };
  db.feedback.push(entry);
  writeLocalDb(db);
  return serializeDoc(entry);
}

async function getUserStats(userId, dailyLimit = 20) {
  let scans;
  let cabinetItems;
  let feedbacks;

  if (isDatabaseConfigured()) {
    await connectDB();
    const [scanDocs, cabinetDocs, fbDocs] = await Promise.all([
      Scan.find({ userId }).sort({ createdAt: -1 }).lean(),
      CabinetItem.find({ userId }).lean(),
      Feedback.find({ userId }).lean()
    ]);
    scans = scanDocs.map(serializeDoc);
    cabinetItems = cabinetDocs.map(serializeDoc);
    feedbacks = fbDocs.map(serializeDoc);
  } else {
    const db = readLocalDb();
    scans = db.scans.filter((s) => s.userId === String(userId)).map(serializeDoc);
    cabinetItems = db.cabinetItems.filter((c) => c.userId === String(userId)).map(serializeDoc);
    feedbacks = db.feedback.filter((f) => f.userId === String(userId)).map(serializeDoc);
  }

  const aiUsedToday = await countAiScansToday(userId);
  const statusCounts = { authentic: 0, suspicious: 0, fake: 0, uncertain: 0 };
  const expiryCounts = { valid: 0, expiring_soon: 0, expired: 0, unreadable: 0 };
  const categoryCounts = {};

  scans.forEach((s) => {
    const a = s.authenticity?.status || 'uncertain';
    if (statusCounts[a] !== undefined) statusCounts[a] += 1;

    const e = s.expiry?.status || 'unreadable';
    if (expiryCounts[e] !== undefined) expiryCounts[e] += 1;

    const cat = s.category || 'Medicine';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  // 7-day trend
  const weeklyTrend = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const nextDay = new Date(d);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const count = scans.filter((s) => {
      const t = new Date(s.createdAt);
      return t >= d && t < nextDay;
    }).length;
    weeklyTrend.push({
      date: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      count
    });
  }

  const accurate = feedbacks.filter((f) => f.wasCorrect).length;
  const totalFeedback = feedbacks.length;
  const accuracyPct = totalFeedback > 0 ? Math.round((accurate / totalFeedback) * 100) : null;

  const expiringAlerts = scans
    .filter((s) => s.expiry?.status === 'expired' || s.expiry?.status === 'expiring_soon')
    .slice(0, 5)
    .map((s) => ({
      id: s.id,
      medicineName: s.medicineName,
      status: s.expiry.status,
      formattedDate: s.expiry.formattedDate,
      timeframeText: s.expiry.timeframeText
    }));

  return {
    totalScans: scans.length,
    totalCabinetCount: cabinetItems.length,
    activeCabinetCount: cabinetItems.filter((c) => c.status === 'active').length,
    aiUsedToday,
    dailyLimit,
    statusCounts,
    expiryCounts,
    categoryCounts,
    weeklyTrend,
    feedbackSummary: {
      total: totalFeedback,
      accurate,
      inaccurate: totalFeedback - accurate,
      accuracyPct
    },
    expiringAlerts
  };
}

async function ensureDemoAccount() {
  if (!demoSeedPromise) {
    demoSeedPromise = (async () => {
      try {
        let user = await findUserByEmail(DEMO_USER_EMAIL);
        if (!user) {
          const passwordHash = await hashPassword(DEMO_USER_PASS);
          user = await createUser({
            name: 'Ayesha Khan (Demo)',
            email: DEMO_USER_EMAIL,
            passwordHash,
            preferredLanguage: 'en'
          });
        }

        const existingScans = await listScans(user.id, { page: 1, limit: 1 });
        if (existingScans.total === 0) {
          const now = Date.now();
          const sampleList = [
            { ...SAMPLE_STRIPS.augmentin, offsetDays: 0 },
            { ...SAMPLE_STRIPS.pand, offsetDays: 1 },
            { ...SAMPLE_STRIPS.dolo650, offsetDays: 3 }
          ];
          const createdScans = [];
          for (const sample of sampleList) {
            const {
              id: _ignoreId,
              sampleKey: _ignoreKey,
              savedToCabinet: _ignoreSaved,
              offsetDays,
              ...rest
            } = sample;
            const created = await createScan(user.id, {
              ...rest,
              source: 'sample',
              provider: 'sample',
              model: 'sample-verified',
              promptVersion: 'v2.1',
              languageUsed: 'en',
              needsRetake: false,
              familyMember: offsetDays === 1 ? 'Mother' : 'Self',
              cabinetCheck: { interactionRisk: 'none', alerts: [], tailoredAdvice: '' },
              createdAt: new Date(now - offsetDays * 86400000).toISOString()
            });
            createdScans.push(created);
          }

          await createCabinetItem(user.id, {
            medicineName: 'Augmentin 625 Duo',
            genericComposition: 'Amoxicillin 500 mg + Clavulanic Acid 125 mg',
            familyMember: 'Self',
            category: 'Antibiotic',
            dosageSchedule: '1 tablet every 12 hours at the start of a meal',
            frequencyPerDay: 2,
            expDate: 'OCT 2027',
            notes: 'Finish full 5-day prescribed course.',
            status: 'active',
            linkedScanId: createdScans[0]?.id || null
          });
          await createCabinetItem(user.id, {
            medicineName: 'Pan-D Capsule',
            genericComposition: 'Pantoprazole 40 mg + Domperidone 30 mg',
            familyMember: 'Mother',
            category: 'Antacid & Gastro',
            dosageSchedule: '1 capsule before breakfast',
            frequencyPerDay: 1,
            expDate: 'AUG 2028',
            notes: 'Take 30 mins before breakfast.',
            status: 'active',
            linkedScanId: createdScans[1]?.id || null
          });
          await createCabinetItem(user.id, {
            medicineName: 'Dolo 650 Strip',
            genericComposition: 'Paracetamol 650 mg',
            familyMember: 'Self',
            category: 'Pain & Fever',
            dosageSchedule: 'Expired — do not consume',
            frequencyPerDay: 1,
            expDate: 'MAR 2025',
            notes: 'Flagged as expired by DawaCheck; replace strip.',
            status: 'expired_disposed',
            linkedScanId: createdScans[2]?.id || null
          });

          if (createdScans[0]) {
            await upsertFeedback({
              scanId: createdScans[0].id,
              userId: user.id,
              wasCorrect: true,
              comment: 'Batch & dosage matched strip.'
            });
          }
          if (createdScans[1]) {
            await upsertFeedback({
              scanId: createdScans[1].id,
              userId: user.id,
              wasCorrect: true,
              comment: 'Accurate capsule identification.'
            });
          }
        }
      } catch (err) {
        console.warn('[DawaCheck seed warning]', err.message);
      }
    })();
  }
  return demoSeedPromise;
}

module.exports = {
  DEMO_USER_EMAIL,
  DEMO_USER_PASS,
  getStorageMode,
  createUser,
  findUserByEmail,
  findUserById,
  updateUserProfile,
  listCabinetItems,
  getCabinetItemById,
  createCabinetItem,
  updateCabinetItem,
  deleteCabinetItem,
  countAiScansToday,
  createScan,
  listScans,
  getScanById,
  deleteScan,
  upsertFeedback,
  getUserStats,
  ensureDemoAccount
};
