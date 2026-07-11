const express = require('express');
const authController = require('../controllers/auth.controller');
const validators = require('../validators/auth.validator');
const { validate } = require('../middleware/validate.middleware');
const { authLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

router.post('/register', authLimiter, validators.register, validate, authController.register);
router.post('/login', authLimiter, validators.login, validate, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.post('/forgot-password', authLimiter, validators.forgotPassword, validate, authController.forgotPassword);
router.post('/reset-password', authLimiter, validators.resetPassword, validate, authController.resetPassword);

module.exports = router;
