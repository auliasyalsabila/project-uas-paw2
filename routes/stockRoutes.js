
const express = require('express');
const router = express.Router();

const stockController = require('../controllers/stockController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const databaseMiddleware = require('../middleware/databaseMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

router.get('/', databaseMiddleware, stockController.getAll);
router.get(
  '/:productId',
  databaseMiddleware,
  validateObjectId({ params: ['productId'] }),
  stockController.getByProduct
);
router.post(
  '/',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ requiredBody: ['produk'] }),
  stockController.create
);
router.put(
  '/:productId',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ params: ['productId'] }),
  stockController.update
);

module.exports = router;
