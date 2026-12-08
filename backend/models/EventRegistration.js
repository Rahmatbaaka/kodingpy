const mongoose = require('mongoose');

const eventRegistrationSchema = new mongoose.Schema(
  {
    event_id: { type: String, required: true, trim: true },
    user_id: { type: String, required: true, trim: true },
    rating_before: { type: Number, required: true, default: 0 },
    rating_after: { type: Number, required: true, default: 0 },
    total_score: { type: Number, required: true, default: 0 },
    total_penalty: { type: Number, required: true, default: 0 },
    problems_solved: { type: Number, required: true, default: 0 },
    registered_at: { type: Date, required: true, default: Date.now },
  },
  {
    collection: 'event_registrations',
    versionKey: false,
  }
);

eventRegistrationSchema.index({ event_id: 1, user_id: 1 }, { unique: true });

module.exports = mongoose.model('EventRegistration', eventRegistrationSchema);
