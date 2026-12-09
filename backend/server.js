if (!process.env.VERCEL) {
  const dns = require('node:dns');
  dns.setServers(['1.1.1.1', '8.8.8.8']);
}

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const leaderboardRoutes = require('./routes/leaderboardRoutes');
const courseRoutes = require('./routes/courseRoutes');
const { publicProblemRouter, myProblemRouter } = require('./routes/problemRoutes');
const submissionRoutes = require('./routes/submissionRoutes');
const eventRoutes = require('./routes/eventRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { getDashboard } = require('./controllers/courseController');
const { protectUser } = require('./middlewares/authMiddleware');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  process.env.CLIENT_URL ? process.env.CLIENT_URL.replace(/\/$/, '') : null,
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Origin tidak diizinkan oleh CORS'));
      }
    },
    credentials: true,
  })
);
app.use(express.json());

// Pastikan koneksi MongoDB selesai sebelum route memproses query
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: null,
    message: 'API kodingPy aktif',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/problems', publicProblemRouter);
app.use('/api/my-problems', myProblemRouter);
app.use('/api/submissions', submissionRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/admin', adminRoutes);
app.get('/api/dashboard', protectUser, getDashboard);
app.use(errorHandler);

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Server backend berjalan di http://localhost:${PORT}`);
    });
  });
}

module.exports = app;