const teamsModel = require('./teams.model');
const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

const getAllTeams = async () => {
  return teamsModel.findAll();
};

const getTeamById = async (teamId) => {
  const team = await teamsModel.findById(teamId);
  if (!team) throw { statusCode: 404, message: 'Team not found' };
  const squad = await teamsModel.getSquad(teamId);
  return { ...team, squad };
};

const assignOwner = async (teamId, memberId, adminId) => {
  const team = await teamsModel.findById(teamId);
  if (!team) throw { statusCode: 404, message: 'Team not found' };

  const memberResult = await query('SELECT * FROM members WHERE id = $1', [memberId]);
  const member = memberResult.rows[0];
  if (!member) throw { statusCode: 404, message: 'Member not found' };
  if (member.status !== 'active') throw { statusCode: 400, message: 'Member must be active to become team owner' };

  // Update member role to owner
  await query(`UPDATE members SET role = 'owner', updated_at = NOW() WHERE id = $1`, [memberId]);

  // Assign as team owner
  await teamsModel.assignOwner(teamId, memberId);

  // Auto-add owner to their team in team_members
  await teamsModel.addMemberToTeam(teamId, memberId, '2024-25', 0, true);

  // Update current_team_id
  await query(`UPDATE members SET current_team_id = $1, updated_at = NOW() WHERE id = $2`, [teamId, memberId]);

  logger.info(`Member ${memberId} assigned as owner of team ${teamId} by admin ${adminId}`);

  const updated = await teamsModel.findById(teamId);
  const squad = await teamsModel.getSquad(teamId);
  return { ...updated, squad };
};

const getSquad = async (teamId, season) => {
  const team = await teamsModel.findById(teamId);
  if (!team) throw { statusCode: 404, message: 'Team not found' };
  return teamsModel.getSquad(teamId, season || '2024-25');
};

const updateTeam = async (teamId, data, adminId) => {
  const team = await teamsModel.findById(teamId);
  if (!team) throw { statusCode: 404, message: 'Team not found' };
  const updated = await teamsModel.update(teamId, data);
  logger.info(`Team ${teamId} updated by admin ${adminId}`);
  return updated;
};

module.exports = { getAllTeams, getTeamById, assignOwner, getSquad, updateTeam };
