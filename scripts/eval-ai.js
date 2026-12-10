const fs = require('fs');
const path = require('path');
const { verifyExpiryAgainstToday, detectDeterministicCabinetOverlaps } = require('../lib/ai');

const evalSetPath = path.join(__dirname, '..', 'docs', 'eval-set.json');
const cases = JSON.parse(fs.readFileSync(evalSetPath, 'utf8'));
const refDate = new Date('2026-12-10T00:00:00Z');

let passed = 0;
const failures = [];

for (const item of cases) {
  const baseExpiry = {
    status: 'unreadable',
    pillLabel: 'Check Stamp',
    formattedDate: item.expDate === 'UNREADABLE' ? 'EXP: NOT VISIBLE' : `EXP: ${item.expDate}`,
    timeframeText: '',
    note: 'Check stamp.'
  };
  const expiryOut = verifyExpiryAgainstToday(item.expDate, baseExpiry, 60, refDate);
  const needsRetake = !item.isMedicineStrip || item.confidence < 60;
  const overlapOut = detectDeterministicCabinetOverlaps(
    {
      medicineName: item.medicineName || 'Medicine',
      genericComposition: item.genericComposition || ''
    },
    item.cabinet || []
  );

  const okExpiry = expiryOut.status === item.expectedExpiryStatus;
  const okRetake = needsRetake === item.expectedNeedsRetake;
  const okOverlap = overlapOut.interactionRisk === item.expectedOverlap;

  if (okExpiry && okRetake && okOverlap) {
    passed += 1;
  } else {
    failures.push({
      id: item.id,
      expected: {
        expiry: item.expectedExpiryStatus,
        retake: item.expectedNeedsRetake,
        overlap: item.expectedOverlap
      },
      got: { expiry: expiryOut.status, retake: needsRetake, overlap: overlapOut.interactionRisk }
    });
  }
}

const accuracy = ((passed / cases.length) * 100).toFixed(1);
console.log(`DawaCheck AI Pipeline Evaluation: ${passed}/${cases.length} passed (${accuracy}%)`);
if (failures.length > 0) {
  console.log('Failures:', JSON.stringify(failures, null, 2));
  process.exit(1);
}
