const mongoose = require('mongoose');

const moduleSchema = new mongoose.Schema(
  {
    module_id: { type: String, required: true, unique: true, trim: true },
    course_id: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    order_index: { type: Number, required: true, min: 1 },
  },
  {
    collection: 'modules',
    versionKey: false,
  }
);

moduleSchema.index({ course_id: 1, order_index: 1 });

module.exports = mongoose.model('Module', moduleSchema);
