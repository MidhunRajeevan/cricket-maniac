const express = require('express');
const router = express.Router();
const biddingController = require('./bidding.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

// ── Existing auction routes ─────────────────────────────────────────
router.get('/auction/active', authenticate, biddingController.getActiveAuction);
router.get('/auction/:id/status', authenticate, biddingController.getAuctionStatus);
router.get('/auction/:id/history', authenticate, biddingController.getBidHistory);

router.post('/auction/create', authenticate, requireRole(['admin']), biddingController.createAuction);
router.post('/auction/:id/start', authenticate, requireRole(['admin']), biddingController.startAuction);
router.post('/auction/:id/next', authenticate, requireRole(['admin']), biddingController.startNextPlayer);
router.post('/auction/:id/sell', authenticate, requireRole(['admin']), biddingController.sellPlayer);
router.post('/auction/:id/unsold', authenticate, requireRole(['admin']), biddingController.markUnsold);
router.post('/auction/:id/complete', authenticate, requireRole(['admin']), biddingController.completeAuction);

router.post('/auction/:id/bid', authenticate, requireRole(['owner']), biddingController.placeBid);

// ── Fee configuration ──────────────────────────────────────────────
router.get('/auction/:id/fees', authenticate, biddingController.getAuctionFeeConfig);
router.post('/auction/:id/fees/configure', authenticate, requireRole(['admin']), biddingController.configureAuctionFees);
router.post('/auction/:id/fees/discount', authenticate, requireRole(['admin']), biddingController.setMemberDiscount);
router.delete('/auction/:id/fees/discount/:memberId', authenticate, requireRole(['admin']), biddingController.removeMemberDiscount);

// ── Enrollment ─────────────────────────────────────────────────────
router.get('/auction/:id/enrollments', authenticate, requireRole(['admin']), biddingController.getEnrollments);
router.post('/auction/:id/enrollment/open', authenticate, requireRole(['admin']), biddingController.openEnrollment);
router.post('/auction/:id/enrollment/member', authenticate, biddingController.enrollMember);
router.post('/auction/:id/enrollment/guest', authenticate, biddingController.enrollGuestPlayer);
router.post('/auction/:id/enrollment/confirm', authenticate, biddingController.confirmEnrollmentPayment);
router.post('/auction/:id/enrollment/close', authenticate, requireRole(['admin']), biddingController.closeEnrollment);

// ── Guest players ──────────────────────────────────────────────────
router.post('/guest-players/register', biddingController.registerGuestPlayer);
router.get('/guest-players', authenticate, requireRole(['admin']), biddingController.getAllGuestPlayers);
router.get('/guest-players/:id', authenticate, requireRole(['admin']), biddingController.getGuestPlayer);
router.post('/guest-players/:id/approve', authenticate, requireRole(['admin']), biddingController.approveGuestPlayer);
router.post('/guest-players/:id/reject', authenticate, requireRole(['admin']), biddingController.rejectGuestPlayer);

module.exports = router;
