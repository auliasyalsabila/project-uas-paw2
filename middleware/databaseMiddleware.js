const connectDB = require('../config/db');

const databaseMiddleware = async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch {
    console.error('Koneksi database gagal');
    res.status(500).json({ message: 'Koneksi database gagal' });
  }
};

module.exports = databaseMiddleware;
