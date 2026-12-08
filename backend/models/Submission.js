const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema(
  {
    submission_id: { type: String, required: true, unique: true, trim: true },
    user_id: { type: String, required: true, trim: true, index: true },
    problem_id: { type: String, required: true, trim: true, index: true },
    event_id: { type: String, default: null, trim: true, index: true },
    source_code: { type: String, required: true },
    status: {
      type: String,
      required: true,
      enum: [
        'Accepted',
        'Wrong Answer',
        'Time Limit Exceeded',
        'Memory Limit Exceeded',
        'Runtime Error',
        'Compilation Error',
        'Pending',
      ],
      default: 'Pending',
      index: true,
    },
    execution_time: { type: Number, required: true, default: 0 },
    memory_used: { type: Number, required: true, default: 0 },
    passed_test_cases: { type: Number, required: true, default: 0 },
    total_test_cases: { type: Number, required: true, default: 0 },
    submitted_at: { type: Date, required: true, default: Date.now, index: true },
  },
  {
    collection: 'submissions',
    versionKey: false,
  }
);

submissionSchema.index({ user_id: 1, problem_id: 1, submitted_at: -1 });

module.exports = mongoose.model('Submission', submissionSchema);
