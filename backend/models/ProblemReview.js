const mongoose = require('mongoose');

const problemReviewSchema = new mongoose.Schema(
  {
    review_id: { type: Number, required: true, unique: true },
    problem_id: { type: String, required: true, trim: true, index: true },
    admin_id: { type: String, required: true, trim: true, index: true },
    review_status: {
      type: String,
      required: true,
      enum: ['APPROVED', 'REJECTED', 'REVISION_NEEDED'],
    },
    feedback_notes: { type: String, default: null },
    reviewed_at: { type: Date, required: true, default: Date.now },
  },
  {
    collection: 'problem_reviews',
    versionKey: false,
  }
);

module.exports = mongoose.model('ProblemReview', problemReviewSchema);
