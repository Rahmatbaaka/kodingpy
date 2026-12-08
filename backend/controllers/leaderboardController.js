const User = require('../models/User');

exports.getLeaderboard = async (req, res, next) => {
  try {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 50;

    const leaderboard = await User.find({})
      .select('user_id username bio rating max_rating created_at -_id')
      .sort({ rating: -1, max_rating: -1, created_at: 1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      data: leaderboard,
      message: 'Daftar leaderboard berhasil diambil.',
    });
  } catch (err) {
    next(err);
  }
};
