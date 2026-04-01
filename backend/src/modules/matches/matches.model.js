const { query } = require('../../shared/config/database');

const MATCH_COLUMNS = `
  m.id, m.title, m.match_type, m.status, m.format, m.venue,
  m.scheduled_at, m.toss_winner_id, m.toss_decision,
  m.team_a_score, m.team_b_score,
  m.team_a_wickets, m.team_b_wickets,
  m.team_a_overs, m.team_b_overs,
  m.winner_team_id, m.man_of_match_id, m.notes,
  m.created_by, m.created_at, m.updated_at,
  ta.id AS team_a_id, ta.name AS team_a_name, ta.short_name AS team_a_short, ta.color AS team_a_color,
  tb.id AS team_b_id, tb.name AS team_b_name, tb.short_name AS team_b_short, tb.color AS team_b_color,
  mom.name AS man_of_match_name,
  wt.name AS winner_team_name
`;

const create = async (data) => {
  const {
    title, match_type, format, venue, scheduled_at,
    team_a_id, team_b_id, notes, created_by
  } = data;
  const result = await query(`
    INSERT INTO matches (title, match_type, format, venue, scheduled_at, team_a_id, team_b_id, notes, created_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *
  `, [title, match_type, format || 'T10', venue || null, scheduled_at,
      team_a_id || null, team_b_id || null, notes || null, created_by]);
  return result.rows[0];
};

const findAll = async (filters = {}) => {
  const conditions = [];
  const params = [];
  let idx = 1;

  if (filters.status) { conditions.push(`m.status = $${idx++}`); params.push(filters.status); }
  if (filters.match_type) { conditions.push(`m.match_type = $${idx++}`); params.push(filters.match_type); }
  if (filters.from) { conditions.push(`m.scheduled_at >= $${idx++}`); params.push(filters.from); }
  if (filters.to) { conditions.push(`m.scheduled_at <= $${idx++}`); params.push(filters.to); }
  if (filters.team_id) {
    conditions.push(`(m.team_a_id = $${idx} OR m.team_b_id = $${idx})`);
    params.push(filters.team_id); idx++;
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 20;
  const offset = (page - 1) * limit;

  const result = await query(`
    SELECT ${MATCH_COLUMNS}
    FROM matches m
    LEFT JOIN teams ta ON ta.id = m.team_a_id
    LEFT JOIN teams tb ON tb.id = m.team_b_id
    LEFT JOIN members mom ON mom.id = m.man_of_match_id
    LEFT JOIN teams wt ON wt.id = m.winner_team_id
    ${where}
    ORDER BY m.scheduled_at DESC
    LIMIT $${idx++} OFFSET $${idx}
  `, [...params, limit, offset]);

  const countResult = await query(`SELECT COUNT(*) FROM matches m ${where}`, params);

  return {
    matches: result.rows,
    total: parseInt(countResult.rows[0].count),
    page,
    limit,
  };
};

const findById = async (id) => {
  const result = await query(`
    SELECT ${MATCH_COLUMNS}
    FROM matches m
    LEFT JOIN teams ta ON ta.id = m.team_a_id
    LEFT JOIN teams tb ON tb.id = m.team_b_id
    LEFT JOIN members mom ON mom.id = m.man_of_match_id
    LEFT JOIN teams wt ON wt.id = m.winner_team_id
    WHERE m.id = $1
  `, [id]);
  return result.rows[0] || null;
};

const getSquad = async (matchId, teamId) => {
  const q = teamId
    ? 'SELECT ms.*, m.name, m.cricket_position, m.batting_style, m.bowling_style, m.jersey_number, m.photo_url FROM match_squads ms JOIN members m ON m.id = ms.member_id WHERE ms.match_id = $1 AND ms.team_id = $2 ORDER BY ms.batting_order ASC'
    : 'SELECT ms.*, m.name, m.cricket_position, m.batting_style, m.bowling_style, m.jersey_number, m.photo_url FROM match_squads ms JOIN members m ON m.id = ms.member_id WHERE ms.match_id = $1 ORDER BY ms.batting_order ASC';
  const params = teamId ? [matchId, teamId] : [matchId];
  const result = await query(q, params);
  return result.rows;
};

const upsertSquadMember = async (matchId, memberId, teamId, options = {}) => {
  const { isCaptain, isWicketKeeper, battingOrder } = options;
  const result = await query(`
    INSERT INTO match_squads (match_id, member_id, team_id, is_captain, is_wicket_keeper, batting_order)
    VALUES ($1, $2, $3, $4, $5, $6)
    ON CONFLICT (match_id, member_id) DO UPDATE
      SET team_id = $3, is_captain = $4, is_wicket_keeper = $5, batting_order = $6
    RETURNING *
  `, [matchId, memberId, teamId, isCaptain || false, isWicketKeeper || false, battingOrder || null]);
  return result.rows[0];
};

const updateScore = async (matchId, teamField, runs, wickets, overs) => {
  // teamField: 'a' or 'b'
  const result = await query(`
    UPDATE matches
    SET team_${teamField}_score = $1,
        team_${teamField}_wickets = $2,
        team_${teamField}_overs = $3,
        updated_at = NOW()
    WHERE id = $4
    RETURNING *
  `, [runs, wickets, overs, matchId]);
  return result.rows[0];
};

const updateStatus = async (matchId, status) => {
  const result = await query(`
    UPDATE matches SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *
  `, [status, matchId]);
  return result.rows[0];
};

const recordResult = async (matchId, data) => {
  const { winnerTeamId, manOfMatchId, teamAScore, teamBScore,
          teamAWickets, teamBWickets, teamAOvers, teamBOvers } = data;
  const result = await query(`
    UPDATE matches SET
      status = 'completed',
      winner_team_id = $1,
      man_of_match_id = $2,
      team_a_score = COALESCE($3, team_a_score),
      team_b_score = COALESCE($4, team_b_score),
      team_a_wickets = COALESCE($5, team_a_wickets),
      team_b_wickets = COALESCE($6, team_b_wickets),
      team_a_overs = COALESCE($7, team_a_overs),
      team_b_overs = COALESCE($8, team_b_overs),
      updated_at = NOW()
    WHERE id = $9
    RETURNING *
  `, [winnerTeamId || null, manOfMatchId || null,
      teamAScore, teamBScore, teamAWickets, teamBWickets,
      teamAOvers, teamBOvers, matchId]);
  return result.rows[0];
};

const getUpcomingMatches = async (limit = 5) => {
  const result = await query(`
    SELECT ${MATCH_COLUMNS}
    FROM matches m
    LEFT JOIN teams ta ON ta.id = m.team_a_id
    LEFT JOIN teams tb ON tb.id = m.team_b_id
    LEFT JOIN members mom ON mom.id = m.man_of_match_id
    LEFT JOIN teams wt ON wt.id = m.winner_team_id
    WHERE m.status = 'scheduled' AND m.scheduled_at > NOW()
    ORDER BY m.scheduled_at ASC
    LIMIT $1
  `, [limit]);
  return result.rows;
};

const getRecentMatches = async (limit = 5) => {
  const result = await query(`
    SELECT ${MATCH_COLUMNS}
    FROM matches m
    LEFT JOIN teams ta ON ta.id = m.team_a_id
    LEFT JOIN teams tb ON tb.id = m.team_b_id
    LEFT JOIN members mom ON mom.id = m.man_of_match_id
    LEFT JOIN teams wt ON wt.id = m.winner_team_id
    WHERE m.status = 'completed'
    ORDER BY m.updated_at DESC
    LIMIT $1
  `, [limit]);
  return result.rows;
};

const getMemberMatchHistory = async (memberId) => {
  const result = await query(`
    SELECT ${MATCH_COLUMNS}, ms.is_captain, ms.batting_order
    FROM matches m
    LEFT JOIN teams ta ON ta.id = m.team_a_id
    LEFT JOIN teams tb ON tb.id = m.team_b_id
    LEFT JOIN members mom ON mom.id = m.man_of_match_id
    LEFT JOIN teams wt ON wt.id = m.winner_team_id
    JOIN match_squads ms ON ms.match_id = m.id AND ms.member_id = $1
    ORDER BY m.scheduled_at DESC
  `, [memberId]);
  return result.rows;
};

const upsertAvailability = async (matchId, memberId, isAvailable, reason) => {
  const result = await query(`
    INSERT INTO match_availability (match_id, member_id, is_available, reason)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (match_id, member_id) DO UPDATE
      SET is_available = $3, reason = $4, responded_at = NOW()
    RETURNING *
  `, [matchId, memberId, isAvailable, reason || null]);
  return result.rows[0];
};

const getAvailability = async (matchId) => {
  const result = await query(`
    SELECT ma.*, m.name, m.cricket_position, m.batting_style, m.bowling_style, m.photo_url
    FROM match_availability ma
    JOIN members m ON m.id = ma.member_id
    WHERE ma.match_id = $1
    ORDER BY ma.is_available DESC, m.name ASC
  `, [matchId]);
  return result.rows;
};

const upsertPlayerStats = async (matchId, memberId, teamId, stats) => {
  const {
    runs_scored = 0, balls_faced = 0, fours = 0, sixes = 0,
    is_out = false, dismissal_type = null,
    overs_bowled = 0, runs_conceded = 0, wickets_taken = 0,
    wides = 0, no_balls = 0,
    catches = 0, run_outs = 0, stumpings = 0
  } = stats;

  const result = await query(`
    INSERT INTO player_match_stats
      (match_id, member_id, team_id,
       runs_scored, balls_faced, fours, sixes, is_out, dismissal_type,
       overs_bowled, runs_conceded, wickets_taken, wides, no_balls,
       catches, run_outs, stumpings)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
    ON CONFLICT (match_id, member_id) DO UPDATE SET
      runs_scored=$4, balls_faced=$5, fours=$6, sixes=$7, is_out=$8, dismissal_type=$9,
      overs_bowled=$10, runs_conceded=$11, wickets_taken=$12, wides=$13, no_balls=$14,
      catches=$15, run_outs=$16, stumpings=$17
    RETURNING *
  `, [matchId, memberId, teamId,
      runs_scored, balls_faced, fours, sixes, is_out, dismissal_type,
      overs_bowled, runs_conceded, wickets_taken, wides, no_balls,
      catches, run_outs, stumpings]);
  return result.rows[0];
};

const getMatchStats = async (matchId) => {
  const result = await query(`
    SELECT pms.*,
      m.name, m.cricket_position, m.photo_url,
      t.name AS team_name, t.color AS team_color
    FROM player_match_stats pms
    JOIN members m ON m.id = pms.member_id
    JOIN teams t ON t.id = pms.team_id
    WHERE pms.match_id = $1
    ORDER BY t.name, pms.runs_scored DESC
  `, [matchId]);
  return result.rows;
};

const getMemberCareerStats = async (memberId) => {
  const result = await query(`
    SELECT
      COUNT(DISTINCT pms.match_id) AS matches_played,
      SUM(pms.runs_scored) AS total_runs,
      MAX(pms.runs_scored) AS best_score,
      SUM(pms.wickets_taken) AS total_wickets,
      SUM(pms.catches) AS total_catches,
      SUM(pms.run_outs) AS total_run_outs,
      SUM(pms.fours) AS total_fours,
      SUM(pms.sixes) AS total_sixes,
      CASE WHEN SUM(CASE WHEN pms.is_out THEN 1 ELSE 0 END) > 0
        THEN ROUND(SUM(pms.runs_scored)::numeric / SUM(CASE WHEN pms.is_out THEN 1 ELSE 0 END), 2)
        ELSE SUM(pms.runs_scored)
      END AS batting_average,
      CASE WHEN SUM(pms.wickets_taken) > 0
        THEN ROUND(SUM(pms.runs_conceded)::numeric / SUM(pms.wickets_taken), 2)
        ELSE NULL
      END AS bowling_average
    FROM player_match_stats pms
    WHERE pms.member_id = $1
  `, [memberId]);
  return result.rows[0];
};

module.exports = {
  create,
  findAll,
  findById,
  getSquad,
  upsertSquadMember,
  updateScore,
  updateStatus,
  recordResult,
  getUpcomingMatches,
  getRecentMatches,
  getMemberMatchHistory,
  upsertAvailability,
  getAvailability,
  upsertPlayerStats,
  getMatchStats,
  getMemberCareerStats,
};
