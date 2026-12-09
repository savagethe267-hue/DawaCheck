const assert = require('assert');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

async function runTests(baseUrl = 'http://localhost:3000') {
  const adminPin = (process.env.ADMIN_PIN || '7857').trim();

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.strictEqual(healthRes.status, 200, 'GET /api/health must return 200');
  const health = await healthRes.json();
  assert.strictEqual(health.ok, true, 'Health ok must be true');

  const htmlRes = await fetch(`${baseUrl}/`);
  assert.strictEqual(htmlRes.status, 200, 'GET / must return 200');
  const html = await htmlRes.text();
  assert.ok(html.includes('DawaCheck'), 'HTML must contain DawaCheck');
  assert.ok(html.includes('btn-admin-toggle'), 'HTML must include Admin toggle button');
  assert.ok(!html.includes(adminPin), 'HTML must never embed the Admin PIN');

  const appJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf8');
  assert.ok(!appJs.includes(adminPin), 'Frontend JS must never hardcode the Admin PIN');

  const checksRes = await fetch(`${baseUrl}/api/checks`);
  assert.strictEqual(checksRes.status, 200, 'GET /api/checks must return 200');
  const checksBody = await checksRes.json();
  assert.strictEqual(checksBody.adminUnlocked, false, 'GET /api/checks without PIN must report locked');
  assert.ok(Array.isArray(checksBody.checks) && checksBody.checks.length >= 3, 'Initial seeded Admin checks must exist');
  const summaryItem = checksBody.checks[0];
  assert.strictEqual(summaryItem.locked, true, 'Visitor Recent Check item must be locked');
  assert.ok(summaryItem.medicineName && summaryItem.category && summaryItem.verificationStatus, 'Summary fields must be present');
  assert.strictEqual(summaryItem.dosage, undefined, 'Visitor Recent Check must not expose dosage');
  assert.strictEqual(summaryItem.purpose, undefined, 'Visitor Recent Check must not expose purpose');
  assert.strictEqual(summaryItem.imageUrl, undefined, 'Visitor Recent Check must not expose imageUrl');
  const initialCount = checksBody.checks.length;

  const adminChecksRes = await fetch(`${baseUrl}/api/checks`, {
    headers: { 'x-admin-pin': adminPin }
  });
  assert.strictEqual(adminChecksRes.status, 200, 'GET /api/checks with Admin PIN must return 200');
  const adminChecksBody = await adminChecksRes.json();
  assert.strictEqual(adminChecksBody.adminUnlocked, true, 'Admin GET /api/checks must report unlocked');
  assert.strictEqual(adminChecksBody.checks[0].locked, false, 'Admin Recent Check item must be unlocked');
  assert.ok(adminChecksBody.checks[0].dosage && adminChecksBody.checks[0].purpose, 'Admin Recent Check must include full dosage and purpose');

  // Open medicine scanning without any PIN
  const sampleRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sampleKey: 'pand' })
  });
  assert.strictEqual(sampleRes.status, 200, 'POST /api/analyze sample must return 200 without PIN');
  const sampleData = await sampleRes.json();
  assert.strictEqual(sampleData.result.medicineName, 'Pan-D Capsule');
  assert.ok(Array.isArray(sampleData.result.authenticity.indicators), 'Authenticity indicators must be an array');

  // Verify empty upload returns 400
  const badRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.strictEqual(badRes.status, 400, 'POST /api/analyze without image must return 400');

  // Verify Admin PIN check endpoint
  const wrongVerify = await fetch(`${baseUrl}/api/admin/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: '0000' })
  });
  assert.strictEqual(wrongVerify.status, 401, 'Wrong PIN must fail verification');

  const okVerify = await fetch(`${baseUrl}/api/admin/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin: adminPin })
  });
  assert.strictEqual(okVerify.status, 200, 'Valid PIN must pass verification');

  const testRecord = {
    id: 'test-verify-strip',
    medicineName: 'Test Paracetamol 500',
    genericComposition: 'Paracetamol 500 mg',
    batchLine: 'BATCH T100 · EXP DEC 2028',
    category: 'Pain & Fever',
    purpose: 'Fever and mild pain relief',
    authenticity: { status: 'authentic', badgeLabel: 'Authentic Strip', pillLabel: 'Verified Real', summary: 'Test check', indicators: [] },
    expiry: { status: 'valid', pillLabel: 'Not Expired', formattedDate: 'EXP: DEC 2028', timeframeText: '24 months left', note: 'Safe' },
    dosage: { population: 'Adults', instructions: '1 tablet every 6h', maxDaily: 'MAX: 4 TABS / 24H', warning: 'Test' }
  };

  // Unauthorized POST /api/checks & DELETE /api/checks must be blocked
  const unauthSave = await fetch(`${baseUrl}/api/checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testRecord)
  });
  assert.strictEqual(unauthSave.status, 401, 'POST /api/checks without PIN must return 401');

  const unauthDel = await fetch(`${baseUrl}/api/checks/sample-augmentin`, { method: 'DELETE' });
  assert.strictEqual(unauthDel.status, 401, 'DELETE /api/checks without PIN must return 401');

  const wrongDel = await fetch(`${baseUrl}/api/checks/sample-augmentin`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': '9999' }
  });
  assert.strictEqual(wrongDel.status, 401, 'DELETE /api/checks with wrong PIN must return 401');

  // Authorized POST and DELETE succeed
  const saveRes = await fetch(`${baseUrl}/api/checks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': adminPin
    },
    body: JSON.stringify(testRecord)
  });
  assert.strictEqual(saveRes.status, 201, 'POST /api/checks with Admin PIN must return 201');

  const delRes = await fetch(`${baseUrl}/api/checks/test-verify-strip`, {
    method: 'DELETE',
    headers: { 'x-admin-pin': adminPin }
  });
  assert.strictEqual(delRes.status, 200, 'DELETE /api/checks/:id with Admin PIN must return 200');
  const delBody = await delRes.json();
  assert.strictEqual(delBody.checks.length, initialCount, 'Admin checks count must remain unchanged after cleanup');

  console.log('ALL_VERIFICATION_CHECKS_PASSED');
}

runTests().catch((err) => {
  console.error('VERIFICATION_FAILED:', err);
  process.exit(1);
});
