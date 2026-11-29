
const express = require('express');
const router = express.Router();

const cartController = require('../controllers/cartController');
const authMiddleware = require('../middleware/authMiddleware');
const databaseMiddleware = require('../middleware/databaseMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

router.get('/', databaseMiddleware, authMiddleware, cartController.getCart);
router.post(
  '/',
  databaseMiddleware,
  authMiddleware,
  validateObjectId({ requiredBody: ['produk'] }),
  cartController.addItem
);
router.put(
  '/:productId',
  databaseMiddleware,
  authMiddleware,
  validateObjectId({ params: ['productId'] }),
  cartController.updateItem
);
router.delete(
  '/:productId',
  databaseMiddleware,
  authMiddleware,
  validateObjectId({ params: ['productId'] }),
  cartController.removeItem
);

module.exports = router;
