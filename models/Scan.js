const mongoose = require('mongoose');

const scanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    cabinetItemId: {
      type: String,
      default: null
    },
    familyMember: {
      type: String,
      default: 'Self',
      trim: true
    },
    source: {
      type: String,
      enum: ['ai-vision', 'sample'],
      default: 'ai-vision'
    },
    provider: { type: String, default: 'sample' },
    model: { type: String, default: 'sample' },
    promptVersion: { type: String, default: 'v2.1' },
    languageUsed: { type: String, enum: ['en', 'ur'], default: 'en' },
    isMedicineStrip: { type: Boolean, default: true },
    needsRetake: { type: Boolean, default: false },
    medicineName: { type: String, required: true, trim: true },
    genericComposition: { type: String, default: '' },
    batchCode: { type: String, default: 'UNREADABLE' },
    mfgDate: { type: String, default: 'UNREADABLE' },
    expDate: { type: String, default: 'UNREADABLE' },
    batchLine: { type: String, default: '' },
    category: { type: String, default: 'Medicine' },
    purpose: { type: String, default: '' },
    authenticity: {
      status: {
        type: String,
        enum: ['authentic', 'suspicious', 'fake', 'uncertain'],
        default: 'uncertain'
      },
      confidenceScore: { type: Number, default: 50 },
      badgeLabel: { type: String, default: 'Check Packaging' },
      pillLabel: { type: String, default: 'Needs Check' },
      summary: { type: String, default: '' },
      indicators: [{ type: String }]
    },
    expiry: {
      status: {
        type: String,
        enum: ['valid', 'expiring_soon', 'expired', 'unreadable'],
        default: 'unreadable'
      },
      pillLabel: { type: String, default: 'Check Stamp' },
      formattedDate: { type: String, default: 'EXP: NOT VISIBLE' },
      timeframeText: { type: String, default: '' },
      note: { type: String, default: '' }
    },
    dosage: {
      population: { type: String, default: 'Adults' },
      instructions: { type: String, default: '' },
      scheduleTags: [{ type: String }],
      maxDaily: { type: String, default: 'CHECK LABEL' },
      warning: { type: String, default: 'Pharmacist check' }
    },
    cabinetCheck: {
      interactionRisk: {
        type: String,
        enum: ['none', 'caution', 'high'],
        default: 'none'
      },
      alerts: [{ type: String }],
      tailoredAdvice: { type: String, default: '' }
    },
    disclaimer: {
      type: String,
      default:
        'Not medical advice. Confirm prescription medicines and unclear stamps with a licensed doctor or pharmacist.'
    },
    imageUrl: { type: String, default: '/assets/logo.png' },
    userNotes: { type: String, default: '' },
    aiLatencyMs: { type: Number, default: 0 }
  },
  {
    timestamps: true
  }
);

scanSchema.index({ userId: 1, createdAt: -1 });
scanSchema.index({ userId: 1, 'expiry.status': 1 });

module.exports = mongoose.models.Scan || mongoose.model('Scan', scanSchema);
