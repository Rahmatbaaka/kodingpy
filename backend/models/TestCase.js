const mongoose = require('mongoose');

const testCaseSchema = new mongoose.Schema(
  {
    test_case_id: { type: String, required: true, unique: true, trim: true },
    problem_id: { type: String, required: true, trim: true, index: true },
    input_data: { type: String, required: true },
    expected_output: { type: String, required: true },
    points: { type: Number, required: true, min: 0, default: 0 },
    is_sample: { type: Boolean, required: true, default: false },
  },
  {
    collection: 'test_cases',
    versionKey: false,
  }
);

module.exports = mongoose.model('TestCase', testCaseSchema);
