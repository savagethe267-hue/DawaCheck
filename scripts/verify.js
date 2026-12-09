const assert = require('assert');

async function runTests(baseUrl = 'http://localhost:3000') {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.strictEqual(healthRes.status, 200, 'GET /api/health must return 200');
  const health = await healthRes.json();
  assert.strictEqual(health.ok, true, 'Health ok must be true');

  const htmlRes = await fetch(`${baseUrl}/`);
  assert.strictEqual(htmlRes.status, 200, 'GET / must return 200');
  const html = await htmlRes.text();
  assert.ok(html.includes('DawaCheck'), 'HTML must contain DawaCheck');

  const checksRes = await fetch(`${baseUrl}/api/checks`);
  assert.strictEqual(checksRes.status, 200, 'GET /api/checks must return 200');
  const checksBody = await checksRes.json();
  assert.ok(Array.isArray(checksBody.checks) && checksBody.checks.length >= 3, 'Initial seeded checks must exist');

  const sampleRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sampleKey: 'pand' })
  });
  assert.strictEqual(sampleRes.status, 200, 'POST /api/analyze sample must return 200');
  const sampleData = await sampleRes.json();
  assert.strictEqual(sampleData.result.medicineName, 'Pan-D Capsule');
  assert.ok(Array.isArray(sampleData.result.authenticity.indicators), 'Authenticity indicators must be an array');

  const saveRes = await fetch(`${baseUrl}/api/checks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 'test-verify-strip',
      medicineName: 'Test Paracetamol 500',
      genericComposition: 'Paracetamol 500 mg',
      batchLine: 'BATCH T100 · EXP DEC 2028',
      category: 'Pain & Fever',
      purpose: 'Fever and mild pain relief',
      authenticity: { status: 'authentic', badgeLabel: 'Authentic Strip', pillLabel: 'Verified Real', summary: 'Test check', indicators: [] },
      expiry: { status: 'valid', pillLabel: 'Not Expired', formattedDate: 'EXP: DEC 2028', timeframeText: '24 months left', note: 'Safe' },
      dosage: { population: 'Adults', instructions: '1 tablet every 6h', maxDaily: 'MAX: 4 TABS / 24H', warning: 'Test' }
    })
  });
  assert.strictEqual(saveRes.status, 201, 'POST /api/checks must return 201');

  const delRes = await fetch(`${baseUrl}/api/checks/test-verify-strip`, { method: 'DELETE' });
  assert.strictEqual(delRes.status, 200, 'DELETE /api/checks/:id must return 200');

  // Verify empty upload returns 400
  const badRes = await fetch(`${baseUrl}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.strictEqual(badRes.status, 400, 'POST /api/analyze without image must return 400');

  console.log('ALL_VERIFICATION_CHECKS_PASSED');
}

runTests().catch((err) => {
  console.error('VERIFICATION_FAILED:', err);
  process.exit(1);
});
