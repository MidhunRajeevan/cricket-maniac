const Joi = require('joi');
const tournamentsModel = require('./tournaments.model');
const paymentsService = require('../payments/payments.service');
const logger = require('../../shared/utils/logger');

const createSchema = Joi.object({
  name: Joi.string().min(3).max(200).required(),
  description: Joi.string().optional().allow(''),
  format: Joi.string().valid('league', 'knockout', 'league_knockout').default('knockout'),
  venue: Joi.string().optional().allow(''),
  start_date: Joi.date().iso().required(),
  end_date: Joi.date().iso().greater(Joi.ref('start_date')).required(),
  registration_deadline: Joi.date().iso().optional(),
  max_teams: Joi.number().integer().min(2).max(64).default(16),
  entry_fee: Joi.number().integer().min(0).default(0),
  prize_pool: Joi.string().optional().allow(''),
  rules: Joi.string().optional().allow(''),
});

const createTournament = async (data, adminId) => {
  const { error, value } = createSchema.validate(data);
  if (error) throw { statusCode: 400, message: error.details[0].message };
  if (value.registration_deadline && new Date(value.registration_deadline) >= new Date(value.start_date)) {
    throw { statusCode: 400, message: 'Registration deadline must be before start date' };
  }
  const tournament = await tournamentsModel.create({ ...value, created_by: adminId });
  logger.info(`Tournament created: ${tournament.name} by admin ${adminId}`);
  return tournament;
};

const publishTournament = async (tournamentId, adminId) => {
  const t = await tournamentsModel.findById(tournamentId);
  if (!t) throw { statusCode: 404, message: 'Tournament not found' };
  if (t.status !== 'draft') throw { statusCode: 400, message: 'Only draft tournaments can be published' };
  return tournamentsModel.updateStatus(tournamentId, 'registration_open');
};

const registerExternalTeam = async (tournamentId, teamData) => {
  const t = await tournamentsModel.findById(tournamentId);
  if (!t) throw { statusCode: 404, message: 'Tournament not found' };
  if (t.status !== 'registration_open') {
    throw { statusCode: 400, message: 'Tournament is not open for registration' };
  }
  if (t.registration_deadline && new Date() > new Date(t.registration_deadline)) {
    throw { statusCode: 400, message: 'Registration deadline has passed' };
  }
  const teams = await tournamentsModel.getTeams(tournamentId);
  if (teams.length >= t.max_teams) {
    throw { statusCode: 400, message: 'Tournament has reached maximum team capacity' };
  }

  const registration = await tournamentsModel.addTeam(tournamentId, teamData);

  if (t.entry_fee > 0) {
    const paymentResult = await paymentsService.initiateGenericPayment(
      'tournament_fee', t.entry_fee, registration.id,
      null, `Tournament entry fee — ${t.name}`
    );
    logger.info(`Payment required for team ${registration.team_name} in tournament ${t.name}`);
    return { registration, paymentOrder: paymentResult.razorpayOrder };
  }

  await tournamentsModel.updateTeamPayment(registration.id, null);
  logger.info(`Team ${registration.team_name} registered for free tournament ${t.name}`);
  return { registration };
};

const approveTeam = async (tournamentTeamId, adminId) => {
  const team = await tournamentsModel.findTeamById(tournamentTeamId);
  if (!team) throw { statusCode: 404, message: 'Tournament team not found' };
  const updated = await tournamentsModel.updateTeamStatus(tournamentTeamId, 'approved', adminId);
  logger.info(`Team ${team.team_name} approved by admin ${adminId}`);
  return updated;
};

const rejectTeam = async (tournamentTeamId, adminId) => {
  const team = await tournamentsModel.findTeamById(tournamentTeamId);
  if (!team) throw { statusCode: 404, message: 'Tournament team not found' };
  const updated = await tournamentsModel.updateTeamStatus(tournamentTeamId, 'rejected', adminId);
  logger.info(`Team ${team.team_name} rejected by admin ${adminId}`);
  return updated;
};

const generateFixtures = async (tournamentId, adminId) => {
  const t = await tournamentsModel.findById(tournamentId);
  if (!t) throw { statusCode: 404, message: 'Tournament not found' };

  const teams = await tournamentsModel.getTeams(tournamentId);
  const approved = teams.filter(tm => tm.registration_status === 'approved');
  if (approved.length < 2) throw { statusCode: 400, message: 'Need at least 2 approved teams to generate fixtures' };

  const fixtures = [];
  // Shuffle teams randomly
  const shuffled = approved.sort(() => Math.random() - 0.5);

  if (t.format === 'knockout' || t.format === 'league_knockout') {
    // Pair teams for round 1
    for (let i = 0; i < shuffled.length - 1; i += 2) {
      const f = await tournamentsModel.createFixture({
        tournament_id: tournamentId,
        round_number: 1,
        round_name: 'Round of ' + shuffled.length,
        team_a_id: shuffled[i].id,
        team_b_id: shuffled[i + 1].id,
      });
      fixtures.push(f);
    }
  } else if (t.format === 'league') {
    // Every team plays every other team
    let round = 1;
    for (let i = 0; i < shuffled.length; i++) {
      for (let j = i + 1; j < shuffled.length; j++) {
        const f = await tournamentsModel.createFixture({
          tournament_id: tournamentId,
          round_number: round++,
          round_name: 'League Match',
          team_a_id: shuffled[i].id,
          team_b_id: shuffled[j].id,
        });
        fixtures.push(f);
      }
    }
  }

  logger.info(`Generated ${fixtures.length} fixtures for tournament ${tournamentId}`);
  return fixtures;
};

const updateFixtureResult = async (fixtureId, resultData, adminId) => {
  const updated = await tournamentsModel.updateFixture(fixtureId, {
    ...resultData,
    status: 'completed',
  });
  if (!updated) throw { statusCode: 404, message: 'Fixture not found' };
  return updated;
};

const addSponsor = async (tournamentId, sponsorData, adminId) => {
  const t = await tournamentsModel.findById(tournamentId);
  if (!t) throw { statusCode: 404, message: 'Tournament not found' };
  return tournamentsModel.addSponsor({ ...sponsorData, tournament_id: tournamentId });
};

const getTournamentSummary = async (tournamentId) => {
  const tournament = await tournamentsModel.findById(tournamentId);
  if (!tournament) throw { statusCode: 404, message: 'Tournament not found' };
  const [teams, fixtures, sponsors] = await Promise.all([
    tournamentsModel.getTeams(tournamentId),
    tournamentsModel.getFixtures(tournamentId),
    tournamentsModel.getSponsors(tournamentId),
  ]);
  const stats = {
    total_teams: teams.length,
    approved_teams: teams.filter(t => t.registration_status === 'approved').length,
    pending_teams: teams.filter(t => t.registration_status === 'pending').length,
    total_fixtures: fixtures.length,
    completed_fixtures: fixtures.filter(f => f.status === 'completed').length,
  };
  return { tournament, teams, fixtures, sponsors, stats };
};

const getAllTournaments = async (filters) => tournamentsModel.findAll(filters);

// ─── Tournament Players & Stats ────────────────────────────────────
const { query } = require('../../shared/config/database');

const addTournamentPlayers = async (tournamentTeamId, players, adminId) => {
  const teamResult = await query(
    'SELECT * FROM tournament_teams WHERE id = $1',
    [tournamentTeamId]
  );
  if (teamResult.rows.length === 0) throw { statusCode: 404, message: 'Tournament team not found' };

  if (!Array.isArray(players) || players.length === 0) {
    throw { statusCode: 400, message: 'players array is required' };
  }

  const created = [];
  for (const p of players) {
    if (!p.name) throw { statusCode: 400, message: 'Each player must have a name' };
    const result = await query(
      `INSERT INTO tournament_players
         (tournament_team_id, name, phone, cricket_position, jersey_number, is_captain)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [tournamentTeamId, p.name, p.phone || null, p.cricket_position || null,
       p.jersey_number || null, p.is_captain || false]
    );
    created.push(result.rows[0]);
  }

  logger.info(`${created.length} players added to tournament team ${tournamentTeamId} by admin ${adminId}`);
  return created;
};

const getTournamentTeamPlayers = async (tournamentTeamId) => {
  const result = await query(
    `SELECT tp.*,
       (
         SELECT json_agg(json_build_object(
           'fixture_id', tps.fixture_id,
           'runs_scored', tps.runs_scored,
           'wickets_taken', tps.wickets_taken,
           'catches', tps.catches
         ))
         FROM tournament_player_stats tps
         WHERE tps.tournament_player_id = tp.id
       ) AS stats_summary
     FROM tournament_players tp
     WHERE tp.tournament_team_id = $1
     ORDER BY tp.jersey_number ASC NULLS LAST, tp.name ASC`,
    [tournamentTeamId]
  );
  return result.rows;
};

const recordTournamentPlayerStats = async (fixtureId, playerStats, adminId) => {
  if (!Array.isArray(playerStats) || playerStats.length === 0) {
    throw { statusCode: 400, message: 'playerStats array is required' };
  }

  const fixtureResult = await query('SELECT * FROM fixtures WHERE id = $1', [fixtureId]);
  if (fixtureResult.rows.length === 0) throw { statusCode: 404, message: 'Fixture not found' };

  const upserted = [];
  for (const s of playerStats) {
    if (!s.tournament_player_id) throw { statusCode: 400, message: 'Each stat entry needs tournament_player_id' };

    const result = await query(
      `INSERT INTO tournament_player_stats
         (fixture_id, tournament_player_id, team_id,
          runs_scored, balls_faced, fours, sixes, is_out, dismissal_type,
          overs_bowled, runs_conceded, wickets_taken, wides, no_balls,
          catches, run_outs)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
       ON CONFLICT (fixture_id, tournament_player_id) DO UPDATE SET
         runs_scored = EXCLUDED.runs_scored,
         balls_faced = EXCLUDED.balls_faced,
         fours = EXCLUDED.fours,
         sixes = EXCLUDED.sixes,
         is_out = EXCLUDED.is_out,
         dismissal_type = EXCLUDED.dismissal_type,
         overs_bowled = EXCLUDED.overs_bowled,
         runs_conceded = EXCLUDED.runs_conceded,
         wickets_taken = EXCLUDED.wickets_taken,
         wides = EXCLUDED.wides,
         no_balls = EXCLUDED.no_balls,
         catches = EXCLUDED.catches,
         run_outs = EXCLUDED.run_outs
       RETURNING *`,
      [fixtureId, s.tournament_player_id, s.team_id || null,
       s.runs_scored || 0, s.balls_faced || 0, s.fours || 0, s.sixes || 0,
       s.is_out || false, s.dismissal_type || null,
       s.overs_bowled || 0, s.runs_conceded || 0, s.wickets_taken || 0,
       s.wides || 0, s.no_balls || 0,
       s.catches || 0, s.run_outs || 0]
    );
    upserted.push(result.rows[0]);
  }

  logger.info(`Stats recorded for ${upserted.length} players in fixture ${fixtureId} by admin ${adminId}`);
  return upserted;
};

const getTournamentPlayerStats = async (tournamentPlayerId) => {
  const playerResult = await query(
    'SELECT * FROM tournament_players WHERE id = $1',
    [tournamentPlayerId]
  );
  if (playerResult.rows.length === 0) throw { statusCode: 404, message: 'Tournament player not found' };
  const player = playerResult.rows[0];

  const statsResult = await query(
    `SELECT tps.*, f.round_name, f.round_number
     FROM tournament_player_stats tps
     JOIN fixtures f ON f.id = tps.fixture_id
     WHERE tps.tournament_player_id = $1
     ORDER BY f.round_number ASC`,
    [tournamentPlayerId]
  );
  const stats = statsResult.rows;

  const career = {
    matches: stats.length,
    total_runs: stats.reduce((s, r) => s + (r.runs_scored || 0), 0),
    total_wickets: stats.reduce((s, r) => s + (r.wickets_taken || 0), 0),
    total_catches: stats.reduce((s, r) => s + (r.catches || 0), 0),
    total_fours: stats.reduce((s, r) => s + (r.fours || 0), 0),
    total_sixes: stats.reduce((s, r) => s + (r.sixes || 0), 0),
  };

  return { player, career, fixtures: stats };
};

const getFixtureScorecard = async (fixtureId) => {
  const fixtureResult = await query(
    `SELECT f.*,
       ta.team_name AS team_a_name,
       tb.team_name AS team_b_name
     FROM fixtures f
     JOIN tournament_teams ta ON ta.id = f.team_a_id
     JOIN tournament_teams tb ON tb.id = f.team_b_id
     WHERE f.id = $1`,
    [fixtureId]
  );
  if (fixtureResult.rows.length === 0) throw { statusCode: 404, message: 'Fixture not found' };
  const fixture = fixtureResult.rows[0];

  const statsResult = await query(
    `SELECT tps.*, tp.name AS player_name, tp.jersey_number, tp.is_captain,
       tt.team_name
     FROM tournament_player_stats tps
     JOIN tournament_players tp ON tp.id = tps.tournament_player_id
     JOIN tournament_teams tt ON tt.id = tps.team_id
     WHERE tps.fixture_id = $1
     ORDER BY tt.team_name, tps.runs_scored DESC`,
    [fixtureId]
  );

  const teamAStats = statsResult.rows.filter(s => s.team_id === fixture.team_a_id);
  const teamBStats = statsResult.rows.filter(s => s.team_id === fixture.team_b_id);

  return {
    fixture,
    team_a: { name: fixture.team_a_name, players: teamAStats },
    team_b: { name: fixture.team_b_name, players: teamBStats },
  };
};

module.exports = {
  createTournament, publishTournament, registerExternalTeam,
  approveTeam, rejectTeam, generateFixtures, updateFixtureResult,
  addSponsor, getTournamentSummary, getAllTournaments,
  // Tournament players & stats
  addTournamentPlayers, getTournamentTeamPlayers, recordTournamentPlayerStats,
  getTournamentPlayerStats, getFixtureScorecard,
};
