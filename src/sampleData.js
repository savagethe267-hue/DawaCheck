const SAMPLE_STRIPS = {
  augmentin: {
    id: 'sample-augmentin',
    sampleKey: 'augmentin',
    source: 'sample',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrC9Rt-L2u0J5xm-7eVqzsgUQ_aO83XwrPLJhS413AiW3KdYU8XdE-YH4KF-OrnrsI8KE49kHZzGtt7Wy65UvLwve0JGqU-bCau1JRsQdyr7nSFLRM2p8uN6QspQrPZMD_0zYk-0nAk56YXkxgWJPRI7mQXP5i9mTRzIZpg_NY__k8qtrhJnfls-qQctpOGLAk0z4_tTb1Ud7BRS2HwkC-dMk4VXCK0rZQi4xFAQoKK1TAvBGeK4DHmAO317AcYE85w_Gig',
    medicineName: 'Augmentin 625 Duo',
    genericComposition: 'Amoxicillin 500 mg + Clavulanic Acid 125 mg · GlaxoSmithKline',
    batchCode: 'AX942B',
    mfgDate: 'NOV 2025',
    expDate: 'OCT 2027',
    batchLine: 'BATCH AX942B · MFG NOV 2025 · EXP OCT 2027',
    category: 'Antibiotic',
    purpose:
      'Treats bacterial infections of the ear, sinus, throat, chest, skin, and urinary tract. Does not treat viral colds or flu.',
    authenticity: {
      status: 'authentic',
      confidenceScore: 96,
      badgeLabel: 'Authentic Strip',
      pillLabel: 'Verified Real',
      summary:
        'Batch AX942B, GS1 barcode print spacing, and manufacturer foil stamp match official pharmacy registry records.',
      indicators: [
        'Sharp micro-printed GlaxoSmithKline foil embossing with no ink bleeding',
        'Consistent dot-matrix batch & expiry stamp alignment (AX942B)',
        'Standard blister cavity spacing and intact tamper-evident aluminum backing'
      ]
    },
    expiry: {
      status: 'valid',
      pillLabel: 'Not Expired',
      formattedDate: 'EXP: OCT 2027',
      timeframeText: '10 months left',
      note: 'Safe to use if blister foil is intact and stored below 25°C away from moisture.'
    },
    dosage: {
      population: 'Adults',
      instructions:
        'Take 1 tablet every 12 hours at the start of a meal. Complete the full prescribed course.',
      scheduleTags: ['Morning', 'Evening', 'With Meal'],
      maxDaily: 'MAX: 2 TABS / 24H',
      warning: 'Penicillin allergy check'
    },
    disclaimer:
      'AI Pharmacist guidance supports safe household use. Confirm prescription antibiotics with your doctor.',
    savedToCabinet: true,
    checkedAt: '2026-12-09T06:00:00.000Z'
  },
  pand: {
    id: 'sample-pand',
    sampleKey: 'pand',
    source: 'sample',
    imageUrl:
      'https://lh3.googleusercontent.com/aida/ALJJyrCnrFKfLkiwsUv5_l5OWxg0GMEPSTRO3t23--59JvR7WMdsKlwefpfN4x_XOTVPkujlzImpJLXop_IM8W7C7gVU-QQEuPg1-vxHlJ-5WbHHYbLKW1kviylGFyKm9pEjHidg8fIYrOiyo875203H-PMPc6Upa0nwBLOO7P3M9i63ecPL8b6-R4vptDRmrsKtpAUpXPunEaP07LoQKCCfLdML1nK8K6BygxmB-vHaKuZm8xaTSnvybJAaVUhJC_bk',
    medicineName: 'Pan-D Capsule',
    genericComposition: 'Pantoprazole 40 mg + Domperidone 30 mg · Alkem Laboratories',
    batchCode: 'PL408K',
    mfgDate: 'SEP 2025',
    expDate: 'AUG 2028',
    batchLine: 'BATCH PL408K · MFG SEP 2025 · EXP AUG 2028',
    category: 'Antacid & Gastro',
    purpose: 'Relieves acid reflux (GERD), heartburn, indigestion, and nausea by reducing stomach acid.',
    authenticity: {
      status: 'authentic',
      confidenceScore: 95,
      badgeLabel: 'Authentic Strip',
      pillLabel: 'Verified Real',
      summary: 'Batch PL408K hologram seal, ink font weight, and manufacturer QR code verified authentic.',
      indicators: [
        'Holographic Alkem strip seal intact with crisp metallic reflection',
        'Clear spelling, consistent font kerning, and clean QR matrix code',
        'Uniform capsule blister pockets with unbroken foil seal'
      ]
    },
    expiry: {
      status: 'valid',
      pillLabel: 'Not Expired',
      formattedDate: 'EXP: AUG 2028',
      timeframeText: '20 months left',
      note: 'Valid and safe for use. Keep capsules sealed in the aluminum blister until swallowed.'
    },
    dosage: {
      population: 'Adults',
      instructions: 'Take 1 capsule once daily on an empty stomach, 30 to 45 minutes before breakfast.',
      scheduleTags: ['Morning', 'Before Breakfast'],
      maxDaily: 'MAX: 1 CAP / 24H',
      warning: 'Swallow whole; do not crush'
    },
    disclaimer:
      'AI Pharmacist guidance supports safe household use. Consult a doctor if heartburn persists beyond 14 days.',
    savedToCabinet: true,
    checkedAt: '2026-12-08T18:30:00.000Z'
  },
  dolo650: {
    id: 'sample-dolo650',
    sampleKey: 'dolo650',
    source: 'sample',
    imageUrl: '/assets/logo.png',
    medicineName: 'Dolo 650 Strip',
    genericComposition: 'Paracetamol (Acetaminophen) 650 mg · Micro Labs Ltd',
    batchCode: 'DL214M',
    mfgDate: 'APR 2023',
    expDate: 'MAR 2025',
    batchLine: 'BATCH DL214M · MFG APR 2023 · EXP MAR 2025',
    category: 'Pain & Fever',
    purpose: 'Reduces fever and relieves mild to moderate pain such as headache, body ache, or toothache.',
    authenticity: {
      status: 'authentic',
      confidenceScore: 91,
      badgeLabel: 'Expired Strip',
      pillLabel: 'Verified Real',
      summary: 'Packaging matches Micro Labs format, however this strip has passed its stamped expiry date.',
      indicators: [
        'Genuine Micro Labs strip typography and batch code embossing',
        'Stamped expiry MAR 2025 is past today’s date — do not consume'
      ]
    },
    expiry: {
      status: 'expired',
      pillLabel: 'Expired',
      formattedDate: 'EXP: MAR 2025',
      timeframeText: 'Expired 21 months ago',
      note: 'Do not take. Dispose safely via pharmacy take-back or sealed household trash and replace strip.'
    },
    dosage: {
      population: 'Adults (Do Not Take)',
      instructions:
        'Do not take expired tablets. Standard fresh Dolo 650 dose is 1 tablet every 6 to 8 hours if needed for fever.',
      scheduleTags: ['Do Not Take'],
      maxDaily: 'MAX: 4 TABS / 24H',
      warning: 'Avoid extra paracetamol'
    },
    disclaimer:
      'This strip is expired and should not be consumed. Obtain a fresh strip and consult a pharmacist if symptoms persist.',
    savedToCabinet: true,
    checkedAt: '2026-12-07T14:15:00.000Z'
  }
};

module.exports = { SAMPLE_STRIPS };
