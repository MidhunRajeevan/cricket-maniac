const express = require('express');
const router = express.Router();
const tournamentsController = require('./tournaments.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

// Public
router.get('/', tournamentsController.getAllTournaments);
router.get('/:id', tournamentsController.getTournamentById);
router.get('/:id/summary', tournamentsController.getTournamentSummary);
router.get('/:id/sponsors', tournamentsController.getSponsors);
router.post('/:id/register', tournamentsController.registerExternalTeam);

// Admin only
router.post('/', authenticate, requireRole(['admin', 'owner']), tournamentsController.createTournament);
router.post('/:id/publish', authenticate, requireRole(['admin', 'owner']), tournamentsController.publishTournament);
router.post('/:id/teams/:teamId/approve', authenticate, requireRole(['admin', 'owner']), tournamentsController.approveTeam);
router.post('/:id/teams/:teamId/reject', authenticate, requireRole(['admin', 'owner']), tournamentsController.rejectTeam);
router.post('/:id/fixtures/generate', authenticate, requireRole(['admin', 'owner']), tournamentsController.generateFixtures);
router.put('/:id/fixtures/:fixtureId', authenticate, requireRole(['admin', 'owner']), tournamentsController.updateFixtureResult);
router.post('/:id/sponsors', authenticate, requireRole(['admin', 'owner']), tournamentsController.addSponsor);

// Tournament players & stats
router.post('/teams/:teamId/players', authenticate, requireRole(['admin', 'owner']), tournamentsController.addTournamentPlayers);
router.get('/teams/:teamId/players', tournamentsController.getTournamentTeamPlayers);
router.post('/fixtures/:fixtureId/stats', authenticate, requireRole(['admin', 'owner']), tournamentsController.recordTournamentPlayerStats);
router.get('/fixtures/:fixtureId/scorecard', tournamentsController.getFixtureScorecard);
router.get('/players/:playerId/stats', tournamentsController.getTournamentPlayerStats);

module.exports = router;
