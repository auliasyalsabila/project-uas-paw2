
const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (typeof authHeader !== 'string' || !authHeader.trim()) {
      return res.status(401).json({
        message: 'Token tidak ditemukan. Silakan login.'
      });
    }

    const token = authHeader.trim().replace(/^Bearer\s+/i, '').trim();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = {
      id: decoded.id,
      role: decoded.role
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Token tidak valid atau sudah kedaluwarsa'
    });
  }
};

module.exports = verifyToken;
