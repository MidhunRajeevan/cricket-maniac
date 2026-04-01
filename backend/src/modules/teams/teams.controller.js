const teamsService = require('./teams.service');
const { success, error } = require('../../shared/utils/apiResponse');

const getAllTeams = async (req, res, next) => {
  try {
    const teams = await teamsService.getAllTeams();
    return success(res, teams, 'Teams fetched');
  } catch (err) {
    next(err);
  }
};

const getTeamById = async (req, res, next) => {
  try {
    const team = await teamsService.getTeamById(req.params.id);
    return success(res, team, 'Team fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const getSquad = async (req, res, next) => {
  try {
    const squad = await teamsService.getSquad(req.params.id, req.query.season);
    return success(res, squad, 'Squad fetched');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const assignOwner = async (req, res, next) => {
  try {
    const { memberId } = req.body;
    if (!memberId) return error(res, 'memberId is required', 400);
    const team = await teamsService.assignOwner(req.params.id, memberId, req.user.id);
    return success(res, team, 'Owner assigned');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

const updateTeam = async (req, res, next) => {
  try {
    const team = await teamsService.updateTeam(req.params.id, req.body, req.user.id);
    return success(res, team, 'Team updated');
  } catch (err) {
    if (err.statusCode) return error(res, err.message, err.statusCode);
    next(err);
  }
};

module.exports = { getAllTeams, getTeamById, getSquad, assignOwner, updateTeam };
