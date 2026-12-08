const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema(
  {
    enrollment_id: { type: String, required: true, unique: true, trim: true },
    user_id: { type: String, required: true, trim: true, index: true },
    course_id: { type: String, required: true, trim: true, index: true },
    progress_percentage: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
      default: 0,
    },
    enrolled_at: { type: Date, required: true, default: Date.now },
  },
  {
    collection: 'enrollments',
    versionKey: false,
  }
);

enrollmentSchema.index({ user_id: 1, course_id: 1 }, { unique: true });

module.exports = mongoose.model('Enrollment', enrollmentSchema);
