const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Admin = require('../models/Admin');

const sendAuthError = (res, statusCode, message) =>
  res.status(statusCode).json({
    success: false,
    data: null,
    message,
  });

const verifyBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { error: 'Akses ditolak. Token Bearer tidak ditemukan.', status: 401 };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return { error: 'Akses ditolak. Token kosong.', status: 401 };
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return { decoded };
  } catch {
    return { error: 'Token tidak valid atau sudah kedaluwarsa.', status: 401 };
  }
};

exports.protectUser = async (req, res, next) => {
  try {
    const { decoded, error, status } = verifyBearerToken(req);
    if (error) {
      return sendAuthError(res, status, error);
    }

    if (!decoded?.user_id || decoded?.role === 'admin') {
      return sendAuthError(res, 403, 'Akses ditolak. Token bukan milik pengguna.');
    }

    const user = await User.findOne({ user_id: String(decoded.user_id) }).lean();
    if (!user) {
      return sendAuthError(res, 401, 'Pengguna tidak ditemukan.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

exports.protectAdmin = async (req, res, next) => {
  try {
    const { decoded, error, status } = verifyBearerToken(req);
    if (error) {
      return sendAuthError(res, status, error);
    }

    if (decoded?.role !== 'admin' || !decoded?.admin_id || !decoded?.admin_level) {
      return sendAuthError(res, 403, 'Akses ditolak. Khusus administrator.');
    }

    const admin = await Admin.findOne({ admin_id: String(decoded.admin_id) }).lean();
    if (!admin) {
      return sendAuthError(res, 401, 'Akun administrator tidak ditemukan.');
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
};
