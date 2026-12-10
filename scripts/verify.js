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

  const unauthRes = await fetch(`${baseUrl}/api/scans`);
  assert.strictEqual(unauthRes.status, 401, 'GET /api/scans without auth must return 401');

  // Login with seeded evaluator demo account
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@dawacheck.app', password: 'DawaCheck@2026' })
  });
  assert.strictEqual(loginRes.status, 200, 'Demo account login must return 200');
  const cookie = (loginRes.headers.get('set-cookie') || '').split(';')[0];
  assert.ok(cookie.includes('dawacheck_token='), 'Auth cookie must be set');

  const scansRes = await fetch(`${baseUrl}/api/scans`, { headers: { Cookie: cookie } });
  assert.strictEqual(scansRes.status, 200, 'GET /api/scans authenticated must return 200');

  const cabinetRes = await fetch(`${baseUrl}/api/cabinet`, { headers: { Cookie: cookie } });
  assert.strictEqual(cabinetRes.status, 200, 'GET /api/cabinet authenticated must return 200');

  const statsRes = await fetch(`${baseUrl}/api/stats`, { headers: { Cookie: cookie } });
  assert.strictEqual(statsRes.status, 200, 'GET /api/stats authenticated must return 200');

  console.log('ALL_VERIFICATION_CHECKS_PASSED');
}

runTests(process.argv[2] || process.env.VERIFY_BASE_URL || 'http://localhost:3000').catch((err) => {
  console.error('VERIFICATION_FAILED:', err);
  process.exit(1);
});
