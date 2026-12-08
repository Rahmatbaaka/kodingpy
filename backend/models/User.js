const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, unique: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true, select: false },
    bio: { type: String, default: null },
    rating: { type: Number, default: 1200, min: 0, index: true },
    max_rating: { type: Number, default: 1200, min: 0 },
    created_at: { type: Date, default: Date.now },
  },
  {
    collection: 'users',
    versionKey: false,
  }
);

module.exports = mongoose.model('User', userSchema);