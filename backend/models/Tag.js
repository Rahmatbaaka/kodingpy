const mongoose = require('mongoose');

const tagSchema = new mongoose.Schema(
  {
    tag_id: { type: Number, required: true, unique: true },
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  {
    collection: 'tags',
    versionKey: false,
  }
);

module.exports = mongoose.model('Tag', tagSchema);
