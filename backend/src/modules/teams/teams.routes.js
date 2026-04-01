const express = require('express');
const router = express.Router();
const teamsController = require('./teams.controller');
const authenticate = require('../../shared/middleware/auth.middleware');
const requireRole = require('../../shared/middleware/role.middleware');

router.get('/', authenticate, teamsController.getAllTeams);
router.get('/:id', authenticate, teamsController.getTeamById);
router.get('/:id/squad', authenticate, teamsController.getSquad);
router.post('/:id/assign-owner', authenticate, requireRole(['admin']), teamsController.assignOwner);
router.put('/:id', authenticate, requireRole(['admin']), teamsController.updateTeam);

module.exports = router;
