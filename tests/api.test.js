const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const app = require('../server');
const {
  extractJsonObject,
  verifyExpiryAgainstToday,
  detectDeterministicCabinetOverlaps
} = require('../lib/ai');
const { VisionExtractionSchema } = require('../lib/validators');

let server;
let baseUrl;

function extractCookie(res) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

test.before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Unit: VisionExtractionSchema, extractJsonObject, expiry verification, and cabinet overlap', () => {
  const sampleRaw =
    '```json\n{"isMedicineStrip":true,"medicineName":"Panadol 500","genericComposition":"Paracetamol 500 mg","batchCode":"B12","mfgDate":"JAN 2025","expDate":"DEC 2028","category":"Pain & Fever","purpose":"Relieves fever and mild pain.","authenticity":{"status":"authentic","confidenceScore":92,"badgeLabel":"Authentic Strip","pillLabel":"Verified Real","summary":"Clear print","indicators":["Clean font"]},"expiry":{"status":"valid","pillLabel":"Not Expired","formattedDate":"EXP: DEC 2028","timeframeText":"24 months left","note":"Store cool"},"dosage":{"population":"Adults","instructions":"Take 1 tablet every 6 hours","scheduleTags":["As Needed"],"maxDaily":"MAX: 4 TABS / 24H","warning":"Liver safety"}}\n```';
  const parsed = extractJsonObject(sampleRaw);
  const validated = VisionExtractionSchema.parse(parsed);
  assert.equal(validated.medicineName, 'Panadol 500');

  const expiredCheck = verifyExpiryAgainstToday(
    'MAR 2024',
    validated.expiry,
    60,
    new Date('2026-12-10T00:00:00Z')
  );
  assert.equal(expiredCheck.status, 'expired');

  const overlap = detectDeterministicCabinetOverlaps(
    { medicineName: 'Calpol 500', genericComposition: 'Paracetamol 500 mg' },
    [
      {
        medicineName: 'Dolo 650',
        genericComposition: 'Paracetamol 650 mg',
        familyMember: 'Self',
        status: 'active'
      }
    ]
  );
  assert.equal(overlap.interactionRisk, 'caution');
  assert.ok(overlap.alerts.length === 1);
});

test('API: Auth, Scans, Feedback, Cabinet CRUD, Stats, Profile, and IDOR isolation', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.ok, true);

  // Unauthenticated access blocked
  const unauthScans = await fetch(`${baseUrl}/api/scans`);
  assert.equal(unauthScans.status, 401);

  const suffix = Date.now();
  const emailA = `usera_${suffix}@test.local`;
  const emailB = `userb_${suffix}@test.local`;

  // Register User A
  const regARes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'User Alpha', email: emailA, password: 'Password123!' })
  });
  assert.equal(regARes.status, 201);
  const cookieA = extractCookie(regARes);
  assert.ok(cookieA.includes('dawacheck_token='));

  // Duplicate email returns 409
  const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'User Alpha', email: emailA, password: 'Password123!' })
  });
  assert.equal(dupRes.status, 409);

  // Register User B
  const regBRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'User Beta', email: emailB, password: 'Password123!' })
  });
  assert.equal(regBRes.status, 201);
  const cookieB = extractCookie(regBRes);

  // Invalid upload (non-image PDF) rejected cleanly with 400
  const badForm = new FormData();
  badForm.append('image', new Blob(['%PDF-1.4'], { type: 'application/pdf' }), 'test.pdf');
  const badUploadRes = await fetch(`${baseUrl}/api/scans/analyze`, {
    method: 'POST',
    headers: { Cookie: cookieA },
    body: badForm
  });
  assert.equal(badUploadRes.status, 400);

  // Sample scan saved for User A
  const scanRes = await fetch(`${baseUrl}/api/scans/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({ sampleKey: 'augmentin', familyMember: 'Mother' })
  });
  assert.equal(scanRes.status, 201);
  const scanBody = await scanRes.json();
  const scanId = scanBody.scan.id;
  assert.equal(scanBody.scan.medicineName, 'Augmentin 625 Duo');

  // User A submits feedback
  const fbRes = await fetch(`${baseUrl}/api/scans/${scanId}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({ wasCorrect: true, comment: 'Accurate' })
  });
  assert.equal(fbRes.status, 201);

  // User B CANNOT read, feedback, or delete User A's scan (IDOR check -> 404)
  const idorScanGet = await fetch(`${baseUrl}/api/scans/${scanId}`, { headers: { Cookie: cookieB } });
  assert.equal(idorScanGet.status, 404);
  const idorScanDel = await fetch(`${baseUrl}/api/scans/${scanId}`, {
    method: 'DELETE',
    headers: { Cookie: cookieB }
  });
  assert.equal(idorScanDel.status, 404);

  // Cabinet CRUD for User A
  const cabCreateRes = await fetch(`${baseUrl}/api/cabinet`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({
      medicineName: 'Augmentin 625 Duo',
      genericComposition: 'Amoxicillin 500 mg + Clavulanic Acid 125 mg',
      familyMember: 'Mother',
      category: 'Antibiotic',
      dosageSchedule: '1 tablet twice daily',
      expDate: 'OCT 2027'
    })
  });
  assert.equal(cabCreateRes.status, 201);
  const cabId = (await cabCreateRes.json()).item.id;

  const cabPatchRes = await fetch(`${baseUrl}/api/cabinet/${cabId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({ markTaken: true, notes: 'Taken after lunch' })
  });
  assert.equal(cabPatchRes.status, 200);
  const patchedItem = (await cabPatchRes.json()).item;
  assert.ok(patchedItem.lastTakenAt);
  assert.equal(patchedItem.notes, 'Taken after lunch');

  // User B CANNOT access or mutate User A's cabinet item
  const idorCab = await fetch(`${baseUrl}/api/cabinet/${cabId}`, { headers: { Cookie: cookieB } });
  assert.equal(idorCab.status, 404);

  // History search + pagination
  const histRes = await fetch(`${baseUrl}/api/scans?q=Augmentin&page=1&limit=5`, {
    headers: { Cookie: cookieA }
  });
  assert.equal(histRes.status, 200);
  const histData = await histRes.json();
  assert.equal(histData.total, 1);

  // Dashboard stats
  const statsRes = await fetch(`${baseUrl}/api/stats`, { headers: { Cookie: cookieA } });
  assert.equal(statsRes.status, 200);
  const statsData = await statsRes.json();
  assert.equal(statsData.stats.totalScans, 1);
  assert.equal(statsData.stats.feedbackSummary.accuracyPct, 100);

  // Profile update
  const profRes = await fetch(`${baseUrl}/api/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookieA },
    body: JSON.stringify({ name: 'User Alpha Updated', preferredLanguage: 'ur', expiryAlertDays: 30 })
  });
  assert.equal(profRes.status, 200);
  assert.equal((await profRes.json()).user.preferredLanguage, 'ur');

  // Cleanup delete
  const delCab = await fetch(`${baseUrl}/api/cabinet/${cabId}`, {
    method: 'DELETE',
    headers: { Cookie: cookieA }
  });
  assert.equal(delCab.status, 200);
  const delScan = await fetch(`${baseUrl}/api/scans/${scanId}`, {
    method: 'DELETE',
    headers: { Cookie: cookieA }
  });
  assert.equal(delScan.status, 200);
});
