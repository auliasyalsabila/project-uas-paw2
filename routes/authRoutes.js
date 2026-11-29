
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const databaseMiddleware = require('../middleware/databaseMiddleware');

router.post('/register', databaseMiddleware, authController.register);
router.post('/login', databaseMiddleware, authController.login);

module.exports = router;
