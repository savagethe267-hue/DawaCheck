const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    scanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scan',
      required: true,
      index: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    wasCorrect: {
      type: Boolean,
      required: true
    },
    comment: {
      type: String,
      default: '',
      trim: true,
      maxlength: 400
    }
  },
  {
    timestamps: true
  }
);

feedbackSchema.index({ scanId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.models.Feedback || mongoose.model('Feedback', feedbackSchema);
