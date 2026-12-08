const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');

const generateUserToken = (user) =>
  jwt.sign(
    { user_id: user.user_id, email: user.email, role: 'user' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

const generateAdminToken = (admin) =>
  jwt.sign(
    {
      admin_id: admin.admin_id,
      admin_level: admin.admin_level,
      role: 'admin',
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

exports.register = async (req, res, next) => {
  try {
    const username = String(req.body.username || req.body.name || '').trim();
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Username, email, dan kata sandi wajib diisi.',
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    }).lean();

    if (existingUser) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Email atau username sudah terdaftar.',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user_id = `USR${Date.now()}`;

    const newUser = await User.create({
      user_id,
      username,
      email,
      password_hash,
      bio: null,
      rating: 1200,
      max_rating: 1200,
      created_at: new Date(),
    });

    const token = generateUserToken(newUser);

    return res.status(201).json({
      success: true,
      data: {
        token,
        user: {
          user_id: newUser.user_id,
          username: newUser.username,
          email: newUser.email,
          rating: newUser.rating,
          max_rating: newUser.max_rating,
        },
      },
      message: 'Registrasi berhasil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Email dan kata sandi wajib diisi.',
      });
    }

    const user = await User.findOne({ email }).select('+password_hash');
    if (!user) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Email atau kata sandi salah.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Email atau kata sandi salah.',
      });
    }

    const token = generateUserToken(user);

    return res.status(200).json({
      success: true,
      data: {
        token,
        user: {
          user_id: user.user_id,
          username: user.username,
          email: user.email,
          rating: user.rating,
          max_rating: user.max_rating,
        },
      },
      message: 'Login berhasil.',
    });
  } catch (err) {
    next(err);
  }
};

exports.adminLogin = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').toLowerCase().trim();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Email dan kata sandi admin wajib diisi.',
      });
    }

    const admin = await Admin.findOne({ email }).select('+password_hash');
    if (!admin) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Email atau kata sandi admin salah.',
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        data: null,
        message: 'Email atau kata sandi admin salah.',
      });
    }

    if (!admin.admin_level) {
      return res.status(403).json({
        success: false,
        data: null,
        message: 'Akun admin tidak memiliki level akses yang valid.',
      });
    }

    const token = generateAdminToken(admin);

    return res.status(200).json({
      success: true,
      data: {
        token,
        admin: {
          admin_id: admin.admin_id,
          username: admin.username,
          email: admin.email,
          admin_level: admin.admin_level,
        },
      },
      message: 'Login admin berhasil.',
    });
  } catch (err) {
    next(err);
  }
};