const mongoose = require('mongoose');

const cabinetItemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    medicineName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140
    },
    genericComposition: {
      type: String,
      default: '',
      trim: true,
      maxlength: 240
    },
    familyMember: {
      type: String,
      default: 'Self',
      trim: true,
      maxlength: 60
    },
    category: {
      type: String,
      default: 'Medicine',
      trim: true,
      maxlength: 60
    },
    dosageSchedule: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    },
    frequencyPerDay: {
      type: Number,
      min: 1,
      max: 12,
      default: 1
    },
    expDate: {
      type: String,
      default: 'UNREADABLE',
      trim: true,
      maxlength: 32
    },
    notes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'expired_disposed'],
      default: 'active'
    },
    linkedScanId: {
      type: String,
      default: null
    },
    lastTakenAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

cabinetItemSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.CabinetItem || mongoose.model('CabinetItem', cabinetItemSchema);
