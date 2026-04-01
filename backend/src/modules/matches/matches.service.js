const Joi = require('joi');
const matchesModel = require('./matches.model');
const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

let io;
const setIO = (socketIO) => { io = socketIO; };

const emitToMatch = (matchId, event, data) => {
  if (io) io.to(`match:${matchId}`).emit(event, data);
};

const createMatchSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  match_type: Joi.string().valid('internal', 'internal_flexible', 'tournament').required(),
  format: Joi.string().valid('T5', 'T10', 'T20').default('T10'),
  venue: Joi.string().max(200).optional().allow(''),
  scheduled_at: Joi.date().iso().greater('now').required().messages({
    'date.greater': 'Match must be scheduled in the future',
  }),
  team_a_id: Joi.string().uuid().optional().allow(null),
  team_b_id: Joi.string().uuid().optional().allow(null),
  notes: Joi.string().optional().allow(''),
});

const createMatch = async (data, adminId) => {
  const { error, value } = createMatchSchema.validate(data);
  if (error) throw { statusCode: 400, message: error.details[0].message };

  if (value.match_type === 'internal') {
    if (!value.team_a_id || !value.team_b_id) {
      throw { statusCode: 400, message: 'Internal matches require both team_a_id and team_b_id' };
    }
    if (value.team_a_id === value.team_b_id) {
      throw { statusCode: 400, message: 'Team A and Team B must be different' };
    }
    const teamCheck = await query('SELECT id FROM teams WHERE id = ANY($1)', [[value.team_a_id, value.team_b_id]]);
    if (teamCheck.rows.length !== 2) throw { statusCode: 404, message: 'One or both teams not found' };
  }

  const match = await matchesModel.create({ ...value, created_by: adminId });

  // Notify all active members (console log placeholder for now)
  const members = await query(`SELECT id, name, phone FROM members WHERE status = 'active'`);
  logger.info(`Availability notification sent to ${members.rows.length} members for match: ${match.title}`);
  members.rows.forEach(m => {
    logger.info(`  → Notify: ${m.name} (${m.phone}) — please confirm availability for "${match.title}"`);
  });

  return match;
};

const markAvailability = async (matchId, memberId, isAvailable, reason) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };
  if (match.status === 'in_progress' || match.status === 'completed') {
    throw { statusCode: 400, message: 'Cannot update availability after match has started' };
  }
  return matchesModel.upsertAvailability(matchId, memberId, isAvailable, reason);
};

const getAvailableMembers = async (matchId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };

  const responses = await matchesModel.getAvailability(matchId);
  const available = responses.filter(r => r.is_available);
  const unavailable = responses.filter(r => !r.is_available);

  const respondedIds = responses.map(r => r.member_id);
  let notResponded = [];
  if (respondedIds.length > 0) {
    const nr = await query(
      `SELECT id, name, cricket_position, phone FROM members WHERE status = 'active' AND id != ALL($1)`,
      [respondedIds]
    );
    notResponded = nr.rows;
  } else {
    const nr = await query(`SELECT id, name, cricket_position, phone FROM members WHERE status = 'active'`);
    notResponded = nr.rows;
  }

  // Group available by position
  const byPosition = {};
  for (const m of available) {
    const pos = m.cricket_position || 'unknown';
    if (!byPosition[pos]) byPosition[pos] = [];
    byPosition[pos].push(m);
  }

  return { available, unavailable, notResponded, byPosition };
};

const buildFlexibleTeams = async (matchId, teamAMemberIds, teamBMemberIds, adminId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };
  if (match.match_type !== 'internal_flexible') {
    throw { statusCode: 400, message: 'buildFlexibleTeams is only for internal_flexible matches' };
  }

  const overlap = teamAMemberIds.filter(id => teamBMemberIds.includes(id));
  if (overlap.length > 0) throw { statusCode: 400, message: 'A member cannot be in both teams' };

  // Clear existing squads
  await query('DELETE FROM match_squads WHERE match_id = $1', [matchId]);

  for (let i = 0; i < teamAMemberIds.length; i++) {
    await matchesModel.upsertSquadMember(matchId, teamAMemberIds[i], null, { battingOrder: i + 1 });
  }
  for (let i = 0; i < teamBMemberIds.length; i++) {
    await matchesModel.upsertSquadMember(matchId, teamBMemberIds[i], null, { battingOrder: i + 1 });
  }

  const squad = await matchesModel.getSquad(matchId, null);
  return { match, squad };
};

const setSquad = async (matchId, teamId, memberIds, captainId, wicketKeeperId, adminId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };
  if (match.status !== 'scheduled') throw { statusCode: 400, message: 'Cannot change squad after match has started' };

  // Validate members belong to this team
  const teamMembers = await query(
    `SELECT member_id FROM team_members WHERE team_id = $1 AND season = '2024-25'`,
    [teamId]
  );
  const teamMemberIds = teamMembers.rows.map(r => r.member_id);
  for (const id of memberIds) {
    if (!teamMemberIds.includes(id)) {
      throw { statusCode: 400, message: `Member ${id} does not belong to this team` };
    }
  }

  // Remove existing squad for this team in this match
  await query('DELETE FROM match_squads WHERE match_id = $1 AND team_id = $2', [matchId, teamId]);

  for (let i = 0; i < memberIds.length; i++) {
    await matchesModel.upsertSquadMember(matchId, memberIds[i], teamId, {
      isCaptain: memberIds[i] === captainId,
      isWicketKeeper: memberIds[i] === wicketKeeperId,
      battingOrder: i + 1,
    });
  }

  return matchesModel.getSquad(matchId, teamId);
};

const startMatch = async (matchId, tossWinnerId, tossDecision, adminId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };
  if (match.status !== 'scheduled') throw { statusCode: 400, message: 'Match is not in scheduled state' };

  await query(`
    UPDATE matches SET status = 'in_progress', toss_winner_id = $1, toss_decision = $2, updated_at = NOW()
    WHERE id = $3
  `, [tossWinnerId || null, tossDecision || null, matchId]);

  const updated = await matchesModel.findById(matchId);
  const squadA = await matchesModel.getSquad(matchId, updated.team_a_id);
  const squadB = await matchesModel.getSquad(matchId, updated.team_b_id);

  emitToMatch(matchId, 'match:started', { match: updated, teamA: squadA, teamB: squadB });
  logger.info(`Match ${matchId} started by admin ${adminId}`);
  return updated;
};

const updateLiveScore = async (matchId, teamId, scoreData, adminId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };
  if (match.status !== 'in_progress') throw { statusCode: 400, message: 'Match is not in progress' };

  const { runs, wickets, overs } = scoreData;
  const isTeamA = match.team_a_id === teamId;
  const isTeamB = match.team_b_id === teamId;
  if (!isTeamA && !isTeamB) throw { statusCode: 400, message: 'Team not part of this match' };

  const teamField = isTeamA ? 'a' : 'b';
  const updated = await matchesModel.updateScore(matchId, teamField, runs, wickets, overs);

  emitToMatch(matchId, 'match:score_updated', {
    matchId,
    teamAScore: updated.team_a_score,
    teamAWickets: updated.team_a_wickets,
    teamAOvers: updated.team_a_overs,
    teamBScore: updated.team_b_score,
    teamBWickets: updated.team_b_wickets,
    teamBOvers: updated.team_b_overs,
    timestamp: new Date().toISOString(),
  });

  return updated;
};

const recordResult = async (matchId, resultData, adminId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };
  if (match.status === 'completed') throw { statusCode: 400, message: 'Match already completed' };

  const updated = await matchesModel.recordResult(matchId, resultData);

  emitToMatch(matchId, 'match:completed', {
    match: updated,
    winner: resultData.winnerTeamId,
    summary: {
      teamAScore: updated.team_a_score,
      teamBScore: updated.team_b_score,
    },
  });

  logger.info(`Match ${matchId} result recorded by admin ${adminId}`);
  return updated;
};

const recordPlayerStats = async (matchId, memberId, stats) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };

  const squadEntry = await query('SELECT team_id FROM match_squads WHERE match_id = $1 AND member_id = $2', [matchId, memberId]);
  const teamId = squadEntry.rows[0]?.team_id || null;

  return matchesModel.upsertPlayerStats(matchId, memberId, teamId, stats);
};

const getMemberStats = async (memberId) => {
  const member = await query('SELECT id, name, cricket_position FROM members WHERE id = $1', [memberId]);
  if (member.rows.length === 0) throw { statusCode: 404, message: 'Member not found' };

  const career = await matchesModel.getMemberCareerStats(memberId);
  const history = await matchesModel.getMemberMatchHistory(memberId);

  return {
    member: member.rows[0],
    career,
    recentMatches: history.slice(0, 10),
  };
};

const getMatchSummary = async (matchId) => {
  const match = await matchesModel.findById(matchId);
  if (!match) throw { statusCode: 404, message: 'Match not found' };

  const squadA = await matchesModel.getSquad(matchId, match.team_a_id);
  const squadB = await matchesModel.getSquad(matchId, match.team_b_id);
  const playerStats = await matchesModel.getMatchStats(matchId);
  const availability = await matchesModel.getAvailability(matchId);

  return { match, squadA, squadB, playerStats, availability };
};

const getAllMatches = async (filters) => {
  return matchesModel.findAll(filters);
};

const getUpcomingMatches = async (limit) => {
  return matchesModel.getUpcomingMatches(limit || 5);
};

const getRecentMatches = async (limit) => {
  return matchesModel.getRecentMatches(limit || 5);
};

module.exports = {
  setIO,
  createMatch,
  markAvailability,
  getAvailableMembers,
  buildFlexibleTeams,
  setSquad,
  startMatch,
  updateLiveScore,
  recordResult,
  recordPlayerStats,
  getMemberStats,
  getMatchSummary,
  getAllMatches,
  getUpcomingMatches,
  getRecentMatches,
};
