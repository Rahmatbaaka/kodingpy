const mongoose = require('mongoose');

const moduleProblemSchema = new mongoose.Schema(
  {
    module_id: { type: String, required: true, trim: true },
    problem_id: { type: String, required: true, trim: true },
    order_index: { type: Number, required: true, min: 1 },
  },
  {
    collection: 'module_problems',
    versionKey: false,
  }
);

moduleProblemSchema.index({ module_id: 1, problem_id: 1 }, { unique: true });
moduleProblemSchema.index({ module_id: 1, order_index: 1 });

module.exports = mongoose.model('ModuleProblem', moduleProblemSchema);
