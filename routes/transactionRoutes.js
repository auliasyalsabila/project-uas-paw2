
const express = require('express');
const router = express.Router();

const transactionController = require('../controllers/transactionController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const databaseMiddleware = require('../middleware/databaseMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

router.get('/', databaseMiddleware, authMiddleware, adminMiddleware, transactionController.getAll);
router.get(
  '/:id',
  databaseMiddleware,
  authMiddleware,
  validateObjectId({ params: ['id'] }),
  transactionController.getById
);
router.post(
  '/pay',
  databaseMiddleware,
  authMiddleware,
  validateObjectId({ requiredBody: ['pesanan'] }),
  transactionController.pay
);

module.exports = router;
