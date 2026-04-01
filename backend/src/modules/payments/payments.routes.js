const express = require('express');
const router = express.Router();
const paymentsController = require('./payments.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

// Razorpay webhook — no auth (Razorpay calls this directly)
router.post('/webhook', paymentsController.handleWebhook);

// Admin only
router.post('/dues/create-bulk', authenticate, requireRole(['admin', 'owner']), paymentsController.createMonthlyDues);
router.get('/dues/all', authenticate, requireRole(['admin', 'owner']), paymentsController.getAllDues);
router.post('/dues/:dueId/waive', authenticate, requireRole(['admin', 'owner']), paymentsController.waiveDue);
router.get('/report', authenticate, requireRole(['admin', 'owner']), paymentsController.getFinancialReport);

// Any authenticated member
router.get('/dues', authenticate, paymentsController.getMemberDues);
router.post('/dues/:dueId/pay', authenticate, paymentsController.initiateDuePayment);
router.post('/verify', authenticate, paymentsController.verifyPayment);
router.post('/initiate', authenticate, paymentsController.initiateGenericPayment);
router.get('/history', authenticate, paymentsController.getPaymentHistory);

module.exports = router;
