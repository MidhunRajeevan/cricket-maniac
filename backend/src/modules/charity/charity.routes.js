const express = require('express');
const router = express.Router();
const charityController = require('./charity.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

// Admin only
router.post('/', authenticate, requireRole(['admin', 'owner']), charityController.createCause);
router.put('/:id', authenticate, requireRole(['admin', 'owner']), charityController.updateCause);
router.post('/:id/complete', authenticate, requireRole(['admin', 'owner']), charityController.completeCause);
router.get('/stats', authenticate, requireRole(['admin', 'owner']), charityController.getCharityStats);

// Any authenticated member
router.get('/', authenticate, charityController.getAllCauses);
router.get('/member/history', authenticate, charityController.getMemberHistory);
router.get('/:id', authenticate, charityController.getCauseById);
router.get('/:id/summary', authenticate, charityController.getCauseSummary);
router.post('/:id/contribute', authenticate, charityController.contribute);
router.post('/:id/confirm', authenticate, charityController.confirmContribution);

module.exports = router;
