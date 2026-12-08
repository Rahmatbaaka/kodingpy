const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema(
  {
    problem_id: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, required: true },
    difficulty: {
      type: String,
      required: true,
      enum: ['Easy', 'Medium', 'Hard'],
      index: true,
    },
    time_limit_ms: { type: Number, required: true, min: 100, default: 1000 },
    memory_limit_mb: { type: Number, required: true, min: 32, default: 256 },
    author_id: { type: String, required: true, trim: true, index: true },
    editorial_content: { type: String, default: null },
    status: {
      type: String,
      required: true,
      enum: ['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'ARCHIVED'],
      default: 'DRAFT',
      index: true,
    },
    created_at: { type: Date, required: true, default: Date.now },
    published_at: { type: Date, default: null },
  },
  {
    collection: 'problems',
    versionKey: false,
  }
);

module.exports = mongoose.model('Problem', problemSchema);
