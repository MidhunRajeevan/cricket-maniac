const express = require('express');
const router = express.Router();
const matchesController = require('./matches.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

// Public (no auth needed)
router.get('/upcoming', matchesController.getUpcomingMatches);
router.get('/recent', matchesController.getRecentMatches);

// Auth required
router.get('/', authenticate, matchesController.getAllMatches);
router.get('/member/:memberId/stats', authenticate, matchesController.getMemberStats);
router.get('/:id', authenticate, matchesController.getMatchById);
router.get('/:id/summary', authenticate, matchesController.getMatchSummary);
router.post('/:id/availability', authenticate, matchesController.markAvailability);

// Admin only
router.post('/', authenticate, requireRole(['admin', 'owner']), matchesController.createMatch);
router.get('/:id/available-members', authenticate, requireRole(['admin', 'owner']), matchesController.getAvailableMembers);
router.post('/:id/squad', authenticate, requireRole(['admin', 'owner']), matchesController.setSquad);
router.post('/:id/flexible-teams', authenticate, requireRole(['admin', 'owner']), matchesController.buildFlexibleTeams);
router.post('/:id/start', authenticate, requireRole(['admin', 'owner']), matchesController.startMatch);
router.put('/:id/score', authenticate, requireRole(['admin', 'owner']), matchesController.updateLiveScore);
router.post('/:id/result', authenticate, requireRole(['admin', 'owner']), matchesController.recordResult);
router.post('/:id/stats', authenticate, requireRole(['admin', 'owner']), matchesController.recordPlayerStats);

// Match guests
router.post('/:id/guests', authenticate, requireRole(['admin', 'owner']), matchesController.addMatchGuest);
router.get('/:id/guests', authenticate, matchesController.getMatchGuests);
router.delete('/:id/guests/:guestId', authenticate, requireRole(['admin', 'owner']), matchesController.removeMatchGuest);

module.exports = router;
