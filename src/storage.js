const fs = require('fs');
const os = require('os');
const path = require('path');
const { SAMPLE_STRIPS } = require('./sampleData');

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'dawacheck-data')
  : path.join(__dirname, '..', 'data');
const CHECKS_FILE = path.join(DATA_DIR, 'checks.json');

function ensureStorage() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CHECKS_FILE)) {
    const initialChecks = [
      SAMPLE_STRIPS.augmentin,
      SAMPLE_STRIPS.pand,
      SAMPLE_STRIPS.dolo650
    ];
    fs.writeFileSync(CHECKS_FILE, JSON.stringify(initialChecks, null, 2), 'utf8');
  }
}

function getChecks() {
  ensureStorage();
  try {
    const raw = fs.readFileSync(CHECKS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_err) {
    return [];
  }
}

function saveCheck(checkRecord) {
  ensureStorage();
  const checks = getChecks();
  const id = checkRecord.id || `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const entry = {
    ...checkRecord,
    id,
    checkedAt: checkRecord.checkedAt || new Date().toISOString()
  };

  const existingIndex = checks.findIndex((item) => item.id === id);
  if (existingIndex >= 0) {
    checks[existingIndex] = entry;
  } else {
    checks.unshift(entry);
  }

  const trimmed = checks.slice(0, 25);
  fs.writeFileSync(CHECKS_FILE, JSON.stringify(trimmed, null, 2), 'utf8');
  return entry;
}

function deleteCheck(id) {
  ensureStorage();
  const checks = getChecks();
  const next = checks.filter((item) => item.id !== id);
  const removed = next.length !== checks.length;
  if (removed) {
    fs.writeFileSync(CHECKS_FILE, JSON.stringify(next, null, 2), 'utf8');
  }
  return removed;
}

module.exports = {
  getChecks,
  saveCheck,
  deleteCheck
};
