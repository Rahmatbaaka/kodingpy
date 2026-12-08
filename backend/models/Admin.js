const mongoose = require('mongoose');

const adminSchema = new mongoose.Schema(
  {
    admin_id: { type: String, required: true, unique: true, trim: true },
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true, select: false },
    admin_level: { type: String, required: true, trim: true },
    created_at: { type: Date, required: true, default: Date.now },
  },
  {
    collection: 'admins',
    versionKey: false,
  }
);

module.exports = mongoose.model('Admin', adminSchema);
