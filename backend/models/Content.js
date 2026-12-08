const mongoose = require('mongoose');

const contentSchema = new mongoose.Schema(
  {
    content_id: { type: String, required: true, unique: true, trim: true },
    module_id: { type: String, required: true, trim: true, index: true },
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['text', 'video'],
    },
    body_url: { type: String, required: true, trim: true },
    order_index: { type: Number, required: true, min: 1 },
  },
  {
    collection: 'contents',
    versionKey: false,
  }
);

contentSchema.index({ module_id: 1, order_index: 1 });

module.exports = mongoose.model('Content', contentSchema);
