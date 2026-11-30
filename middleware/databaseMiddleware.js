const connectDB = require('../config/db');

const databaseMiddleware = async (req, res, next) => {
  await connectDB();
  next();
};

module.exports = databaseMiddleware;
