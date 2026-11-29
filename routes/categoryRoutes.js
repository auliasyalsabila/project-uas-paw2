
const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');
const databaseMiddleware = require('../middleware/databaseMiddleware');
const validateObjectId = require('../middleware/validateObjectId');

router.get('/', databaseMiddleware, categoryController.getAll);
router.get(
  '/:id',
  databaseMiddleware,
  validateObjectId({ params: ['id'] }),
  categoryController.getById
);
router.post('/', databaseMiddleware, authMiddleware, adminMiddleware, categoryController.create);
router.put(
  '/:id',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ params: ['id'] }),
  categoryController.update
);
router.delete(
  '/:id',
  databaseMiddleware,
  authMiddleware,
  adminMiddleware,
  validateObjectId({ params: ['id'] }),
  categoryController.remove
);

module.exports = router;
