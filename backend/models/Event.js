const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    event_id: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: null },
    event_type: {
      type: String,
      required: true,
      enum: ['CONTEST', 'CLASS_EXAM', 'TRAINING_CAMP'],
    },
    scoring_type: {
      type: String,
      required: true,
      enum: ['ICPC', 'IOI', 'PASS_FAIL'],
    },
    start_time: { type: Date, required: true, index: true },
    end_time: { type: Date, required: true },
    freeze_time: { type: Date, default: null },
    is_rated: { type: Boolean, required: true, default: false },
    admin_id: { type: String, required: true, trim: true, index: true },
  },
  {
    collection: 'events',
    versionKey: false,
  }
);

module.exports = mongoose.model('Event', eventSchema);
