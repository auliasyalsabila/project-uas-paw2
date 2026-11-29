
const express = require('express');
const router = express.Router();

const productController = require('../controllers/productController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const databaseMiddleware = require('../middleware/databaseMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

router.get(
  '/',
  databaseMiddleware,
  validateObjectId({ query: ['kategori'] }),
  productController.getAll
);
router.get(
  '/:id',
  databaseMiddleware,
  validateObjectId({ params: ['id'] }),
  productController.getById
);
router.post(
  '/',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ requiredBody: ['kategori'] }),
  productController.create
);
router.put(
  '/:id',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ params: ['id'], body: ['kategori'] }),
  productController.update
);
router.delete(
  '/:id',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ params: ['id'] }),
  productController.remove
);

module.exports = router;
