const errorHandler = (err, req, res, next) => {
  console.error('Server Error:', err.message);

  if (err.code === 11000) {
    return res.status(400).json({
      success: false,
      data: null,
      message: 'Data duplikat terdeteksi pada database.',
    });
  }

  return res.status(err.statusCode || 500).json({
    success: false,
    data: null,
    message: err.message || 'Terjadi kesalahan pada server.',
  });
};

module.exports = errorHandler;