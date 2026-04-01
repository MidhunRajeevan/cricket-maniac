const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const authenticate = require('../../shared/middleware/auth.middleware');

router.post('/send-otp', authController.sendOTP);
router.post('/verify-otp', authController.verifyOTP);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
