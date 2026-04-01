const matchesService = require('./matches.service');
const matchGuestsService = require('./match_guests.service');
const { success, error } = require('../../shared/utils/apiResponse');

const createMatch = async (req, res, next) => {
  try {
    const match = await matchesService.createMatch(req.body, req.user.id);
    return success(res, match, 'Match created', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAllMatches = async (req, res, next) => {
  try {
    const result = await matchesService.getAllMatches(req.query);
    return success(res, result, 'Matches fetched');
  } catch (err) { next(err); }
};

const getUpcomingMatches = async (req, res, next) => {
  try {
    const matches = await matchesService.getUpcomingMatches(req.query.limit);
    return success(res, matches, 'Upcoming matches fetched');
  } catch (err) { next(err); }
};

const getRecentMatches = async (req, res, next) => {
  try {
    const matches = await matchesService.getRecentMatches(req.query.limit);
    return success(res, matches, 'Recent matches fetched');
  } catch (err) { next(err); }
};

const getMatchById = async (req, res, next) => {
  try {
    const match = await matchesService.getMatchSummary(req.params.id);
    return success(res, match, 'Match fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getMatchSummary = async (req, res, next) => {
  try {
    const summary = await matchesService.getMatchSummary(req.params.id);
    return success(res, summary, 'Match summary fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getAvailableMembers = async (req, res, next) => {
  try {
    const result = await matchesService.getAvailableMembers(req.params.id);
    return success(res, result, 'Available members fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const markAvailability = async (req, res, next) => {
  try {
    const { is_available, reason } = req.body;
    if (is_available === undefined) return error(res, 'is_available is required', 400);
    const result = await matchesService.markAvailability(req.params.id, req.user.id, is_available, reason);
    return success(res, result, 'Availability recorded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const setSquad = async (req, res, next) => {
  try {
    const { teamId, memberIds, captainId, wicketKeeperId } = req.body;
    if (!teamId || !memberIds?.length) return error(res, 'teamId and memberIds are required', 400);
    const squad = await matchesService.setSquad(req.params.id, teamId, memberIds, captainId, wicketKeeperId, req.user.id);
    return success(res, squad, 'Squad set');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const buildFlexibleTeams = async (req, res, next) => {
  try {
    const { teamAMemberIds, teamBMemberIds } = req.body;
    if (!teamAMemberIds?.length || !teamBMemberIds?.length) {
      return error(res, 'teamAMemberIds and teamBMemberIds are required', 400);
    }
    const result = await matchesService.buildFlexibleTeams(req.params.id, teamAMemberIds, teamBMemberIds, req.user.id);
    return success(res, result, 'Flexible teams built');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const startMatch = async (req, res, next) => {
  try {
    const { toss_winner_id, toss_decision } = req.body;
    const match = await matchesService.startMatch(req.params.id, toss_winner_id, toss_decision, req.user.id);
    return success(res, match, 'Match started');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const updateLiveScore = async (req, res, next) => {
  try {
    const { team_id, runs, wickets, overs } = req.body;
    if (!team_id || runs === undefined) return error(res, 'team_id and runs are required', 400);
    const match = await matchesService.updateLiveScore(req.params.id, team_id, { runs, wickets, overs }, req.user.id);
    return success(res, match, 'Score updated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const recordResult = async (req, res, next) => {
  try {
    const match = await matchesService.recordResult(req.params.id, req.body, req.user.id);
    return success(res, match, 'Result recorded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const recordPlayerStats = async (req, res, next) => {
  try {
    const { memberId, ...stats } = req.body;
    if (!memberId) return error(res, 'memberId is required', 400);
    const result = await matchesService.recordPlayerStats(req.params.id, memberId, stats);
    return success(res, result, 'Player stats recorded');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getMemberStats = async (req, res, next) => {
  try {
    const result = await matchesService.getMemberStats(req.params.memberId);
    return success(res, result, 'Member stats fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const addMatchGuest = async (req, res, next) => {
  try {
    const guest = await matchGuestsService.addMatchGuest(req.params.id, req.body, req.user.id);
    return success(res, guest, 'Match guest added', 201);
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getMatchGuests = async (req, res, next) => {
  try {
    const guests = await matchGuestsService.getMatchGuests(req.params.id);
    return success(res, guests, 'Match guests fetched');
  } catch (err) { next(err); }
};

const removeMatchGuest = async (req, res, next) => {
  try {
    const result = await matchGuestsService.removeMatchGuest(req.params.id, req.params.guestId, req.user.id);
    return success(res, result, 'Match guest removed');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

module.exports = {
  createMatch, getAllMatches, getUpcomingMatches, getRecentMatches,
  getMatchById, getMatchSummary, getAvailableMembers, markAvailability,
  setSquad, buildFlexibleTeams, startMatch, updateLiveScore,
  recordResult, recordPlayerStats, getMemberStats,
  addMatchGuest, getMatchGuests, removeMatchGuest,
};
