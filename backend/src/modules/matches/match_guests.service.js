const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

const addMatchGuest = async (matchId, guestData, adminId) => {
  const { name, phone, cricket_position, team_id } = guestData;
  if (!name) throw { statusCode: 400, message: 'name is required' };

  const matchResult = await query(
    "SELECT * FROM matches WHERE id = $1 AND status = 'scheduled'",
    [matchId]
  );
  if (matchResult.rows.length === 0) {
    throw { statusCode: 404, message: 'Match not found or not in scheduled state' };
  }
  const match = matchResult.rows[0];

  if (team_id) {
    const validTeam = match.team_a_id === team_id || match.team_b_id === team_id;
    if (!validTeam) {
      throw { statusCode: 400, message: 'team_id must be one of the match teams' };
    }
  }

  const result = await query(
    `INSERT INTO match_guests
       (match_id, name, phone, cricket_position, team_id, added_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [matchId, name, phone || null, cricket_position || null, team_id || null, adminId]
  );

  logger.info(`Match guest ${name} added to match ${matchId} by admin ${adminId}`);
  return result.rows[0];
};

const getMatchGuests = async (matchId) => {
  const result = await query(
    `SELECT mg.*, t.name AS team_name
     FROM match_guests mg
     LEFT JOIN teams t ON t.id = mg.team_id
     WHERE mg.match_id = $1
     ORDER BY mg.created_at ASC`,
    [matchId]
  );
  return result.rows;
};

const removeMatchGuest = async (matchId, guestId, adminId) => {
  const existing = await query(
    'SELECT * FROM match_guests WHERE id = $1 AND match_id = $2',
    [guestId, matchId]
  );
  if (existing.rows.length === 0) {
    throw { statusCode: 404, message: 'Match guest not found' };
  }

  await query('DELETE FROM match_guests WHERE id = $1', [guestId]);
  logger.info(`Match guest ${guestId} removed from match ${matchId} by admin ${adminId}`);
  return { removed: true };
};

module.exports = { addMatchGuest, getMatchGuests, removeMatchGuest };
