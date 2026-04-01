const tournamentsService = require('./tournaments.service');
const tournamentsModel = require('./tournaments.model');
const { success, error } = require('../../shared/utils/apiResponse');

const createTournament = async (req, res, next) => {
  try {
    const t = await tournamentsService.createTournament(req.body, req.user.id);
    return success(res, t, 'Tournament created', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAllTournaments = async (req, res, next) => {
  try {
    const result = await tournamentsService.getAllTournaments(req.query);
    return success(res, result, 'Tournaments fetched');
  } catch (err) { next(err); }
};

const getTournamentById = async (req, res, next) => {
  try {
    const t = await tournamentsModel.findById(req.params.id);
    if (!t) return error(res, 'Tournament not found', 404);
    return success(res, t, 'Tournament fetched');
  } catch (err) { next(err); }
};

const getTournamentSummary = async (req, res, next) => {
  try {
    const summary = await tournamentsService.getTournamentSummary(req.params.id);
    return success(res, summary, 'Tournament summary fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const publishTournament = async (req, res, next) => {
  try {
    const t = await tournamentsService.publishTournament(req.params.id, req.user.id);
    return success(res, t, 'Tournament published');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const registerExternalTeam = async (req, res, next) => {
  try {
    const result = await tournamentsService.registerExternalTeam(req.params.id, req.body);
    return success(res, result, 'Team registered', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const approveTeam = async (req, res, next) => {
  try {
    const team = await tournamentsService.approveTeam(req.params.teamId, req.user.id);
    return success(res, team, 'Team approved');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const rejectTeam = async (req, res, next) => {
  try {
    const team = await tournamentsService.rejectTeam(req.params.teamId, req.user.id);
    return success(res, team, 'Team rejected');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const generateFixtures = async (req, res, next) => {
  try {
    const fixtures = await tournamentsService.generateFixtures(req.params.id, req.user.id);
    return success(res, fixtures, `${fixtures.length} fixtures generated`);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const updateFixtureResult = async (req, res, next) => {
  try {
    const fixture = await tournamentsService.updateFixtureResult(req.params.fixtureId, req.body, req.user.id);
    return success(res, fixture, 'Fixture updated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const addSponsor = async (req, res, next) => {
  try {
    if (!req.body.name) return error(res, 'name is required', 400);
    const sponsor = await tournamentsService.addSponsor(req.params.id, req.body, req.user.id);
    return success(res, sponsor, 'Sponsor added', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getSponsors = async (req, res, next) => {
  try {
    const sponsors = await tournamentsModel.getSponsors(req.params.id);
    return success(res, sponsors, 'Sponsors fetched');
  } catch (err) { next(err); }
};

const addTournamentPlayers = async (req, res, next) => {
  try {
    const players = await tournamentsService.addTournamentPlayers(req.params.teamId, req.body.players, req.user.id);
    return success(res, players, `${players.length} players added`, 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getTournamentTeamPlayers = async (req, res, next) => {
  try {
    const players = await tournamentsService.getTournamentTeamPlayers(req.params.teamId);
    return success(res, players, 'Players fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const recordTournamentPlayerStats = async (req, res, next) => {
  try {
    const result = await tournamentsService.recordTournamentPlayerStats(
      req.params.fixtureId, req.body.playerStats, req.user.id
    );
    return success(res, result, 'Stats recorded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getTournamentPlayerStats = async (req, res, next) => {
  try {
    const result = await tournamentsService.getTournamentPlayerStats(req.params.playerId);
    return success(res, result, 'Player stats fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getFixtureScorecard = async (req, res, next) => {
  try {
    const scorecard = await tournamentsService.getFixtureScorecard(req.params.fixtureId);
    return success(res, scorecard, 'Scorecard fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

module.exports = {
  createTournament, getAllTournaments, getTournamentById, getTournamentSummary,
  publishTournament, registerExternalTeam, approveTeam, rejectTeam,
  generateFixtures, updateFixtureResult, addSponsor, getSponsors,
  addTournamentPlayers, getTournamentTeamPlayers, recordTournamentPlayerStats,
  getTournamentPlayerStats, getFixtureScorecard,
};
