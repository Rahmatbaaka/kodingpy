const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema(
  {
    course_id: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: null },
    level: {
      type: String,
      required: true,
      enum: ['Beginner', 'Intermediate', 'Advanced'],
    },
    admin_id: { type: String, required: true, trim: true, index: true },
    created_at: { type: Date, required: true, default: Date.now },
  },
  {
    collection: 'courses',
    versionKey: false,
  }
);

module.exports = mongoose.model('Course', courseSchema);
