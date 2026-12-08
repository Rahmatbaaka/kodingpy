const mongoose = require('mongoose');

const problemTagSchema = new mongoose.Schema(
  {
    problem_id: { type: String, required: true, trim: true },
    tag_id: { type: Number, required: true },
  },
  {
    collection: 'problem_tags',
    versionKey: false,
  }
);

problemTagSchema.index({ problem_id: 1, tag_id: 1 }, { unique: true });

module.exports = mongoose.model('ProblemTag', problemTagSchema);
