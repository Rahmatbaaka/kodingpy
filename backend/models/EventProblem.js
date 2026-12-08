const mongoose = require('mongoose');

const eventProblemSchema = new mongoose.Schema(
  {
    event_id: { type: String, required: true, trim: true },
    problem_id: { type: String, required: true, trim: true },
    problem_letter: { type: String, required: true, trim: true },
    max_score: { type: Number, required: true, min: 1 },
  },
  {
    collection: 'event_problems',
    versionKey: false,
  }
);

eventProblemSchema.index({ event_id: 1, problem_id: 1 }, { unique: true });

module.exports = mongoose.model('EventProblem', eventProblemSchema);
