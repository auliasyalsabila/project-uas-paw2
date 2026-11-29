
const express = require('express');
const router = express.Router();

const orderController = require('../controllers/orderController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const databaseMiddleware = require('../middleware/databaseMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

router.get('/', databaseMiddleware, authMiddleware, orderController.getAll);
router.get(
  '/:id',
  databaseMiddleware,
  authMiddleware,
  validateObjectId({ params: ['id'] }),
  orderController.getById
);
router.post('/checkout', databaseMiddleware, authMiddleware, orderController.checkout);
router.put(
  '/:id/status',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ params: ['id'] }),
  orderController.updateStatus
);

module.exports = router;
