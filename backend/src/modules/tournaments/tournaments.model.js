const { query } = require('../../shared/config/database');

const create = async (data) => {
  const { name, description, format, venue, start_date, end_date,
          registration_deadline, max_teams, entry_fee, prize_pool, rules, created_by } = data;
  const result = await query(`
    INSERT INTO tournaments
      (name, description, format, venue, start_date, end_date,
       registration_deadline, max_teams, entry_fee, prize_pool, rules, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING *
  `, [name, description || null, format || 'knockout', venue || null,
      start_date, end_date, registration_deadline || null,
      max_teams || 16, entry_fee || 0, prize_pool || null, rules || null, created_by]);
  return result.rows[0];
};

const findAll = async (filters = {}) => {
  const conditions = [];
  const params = [];
  let idx = 1;
  if (filters.status) { conditions.push(`status = $${idx++}`); params.push(filters.status); }
  if (filters.format) { conditions.push(`format = $${idx++}`); params.push(filters.format); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 20;
  const offset = (page - 1) * limit;
  const result = await query(`
    SELECT t.*,
      (SELECT COUNT(*) FROM tournament_teams tt WHERE tt.tournament_id = t.id) AS team_count
    FROM tournaments t ${where}
    ORDER BY t.start_date ASC
    LIMIT $${idx++} OFFSET $${idx}
  `, [...params, limit, offset]);
  const countResult = await query(`SELECT COUNT(*) FROM tournaments ${where}`, params);
  return { tournaments: result.rows, total: parseInt(countResult.rows[0].count), page, limit };
};

const findById = async (id) => {
  const result = await query('SELECT * FROM tournaments WHERE id = $1', [id]);
  return result.rows[0] || null;
};

const update = async (id, data) => {
  const allowed = ['name', 'description', 'format', 'venue', 'start_date', 'end_date',
                   'registration_deadline', 'max_teams', 'entry_fee', 'prize_pool', 'banner_url', 'rules'];
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) { fields.push(`${key} = $${idx++}`); values.push(data[key]); }
  }
  if (!fields.length) return findById(id);
  fields.push('updated_at = NOW()');
  values.push(id);
  const result = await query(`UPDATE tournaments SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`, values);
  return result.rows[0];
};

const updateStatus = async (id, status) => {
  const result = await query(
    `UPDATE tournaments SET status = $1::tournament_status, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, id]
  );
  return result.rows[0];
};

const addTeam = async (tournamentId, teamData) => {
  const { team_name, captain_name, captain_phone, captain_email,
          city, player_count, is_internal_team, internal_team_id } = teamData;
  const result = await query(`
    INSERT INTO tournament_teams
      (tournament_id, team_name, captain_name, captain_phone, captain_email,
       city, player_count, is_internal_team, internal_team_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *
  `, [tournamentId, team_name, captain_name, captain_phone, captain_email || null,
      city || null, player_count || 11, is_internal_team || false, internal_team_id || null]);
  return result.rows[0];
};

const getTeams = async (tournamentId) => {
  const result = await query(`
    SELECT tt.*, m.name AS approved_by_name
    FROM tournament_teams tt
    LEFT JOIN members m ON m.id = tt.approved_by
    WHERE tt.tournament_id = $1
    ORDER BY tt.registered_at ASC
  `, [tournamentId]);
  return result.rows;
};

const findTeamById = async (id) => {
  const result = await query('SELECT * FROM tournament_teams WHERE id = $1', [id]);
  return result.rows[0] || null;
};

const updateTeamStatus = async (id, status, approvedBy) => {
  const result = await query(`
    UPDATE tournament_teams
    SET registration_status = $1::registration_status,
        approved_by = $2,
        approved_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE NULL END
    WHERE id = $3 RETURNING *
  `, [status, approvedBy || null, id]);
  return result.rows[0];
};

const updateTeamPayment = async (id, paymentId) => {
  const result = await query(
    `UPDATE tournament_teams SET payment_id = $1, fee_paid = TRUE WHERE id = $2 RETURNING *`,
    [paymentId, id]
  );
  return result.rows[0];
};

const createFixture = async (data) => {
  const { tournament_id, round_number, round_name, team_a_id, team_b_id, venue, scheduled_at } = data;
  const result = await query(`
    INSERT INTO fixtures (tournament_id, round_number, round_name, team_a_id, team_b_id, venue, scheduled_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *
  `, [tournament_id, round_number, round_name || `Round ${round_number}`,
      team_a_id, team_b_id, venue || null, scheduled_at || null]);
  return result.rows[0];
};

const getFixtures = async (tournamentId) => {
  const result = await query(`
    SELECT f.*,
      ta.team_name AS team_a_name,
      tb.team_name AS team_b_name,
      tw.team_name AS winner_name
    FROM fixtures f
    JOIN tournament_teams ta ON ta.id = f.team_a_id
    JOIN tournament_teams tb ON tb.id = f.team_b_id
    LEFT JOIN tournament_teams tw ON tw.id = f.winner_id
    WHERE f.tournament_id = $1
    ORDER BY f.round_number ASC, f.created_at ASC
  `, [tournamentId]);
  return result.rows;
};

const updateFixture = async (id, data) => {
  const { team_a_score, team_b_score, team_a_wickets, team_b_wickets,
          winner_id, status, venue, scheduled_at } = data;
  const result = await query(`
    UPDATE fixtures SET
      team_a_score = COALESCE($1, team_a_score),
      team_b_score = COALESCE($2, team_b_score),
      team_a_wickets = COALESCE($3, team_a_wickets),
      team_b_wickets = COALESCE($4, team_b_wickets),
      winner_id = COALESCE($5, winner_id),
      status = COALESCE($6::fixture_status, status),
      venue = COALESCE($7, venue),
      scheduled_at = COALESCE($8, scheduled_at)
    WHERE id = $9
    RETURNING *
  `, [team_a_score, team_b_score, team_a_wickets, team_b_wickets,
      winner_id || null, status || null, venue || null, scheduled_at || null, id]);
  return result.rows[0];
};

const addSponsor = async (data) => {
  const { tournament_id, name, logo_url, website_url, sponsorship_type, display_order } = data;
  const result = await query(`
    INSERT INTO sponsors (tournament_id, name, logo_url, website_url, sponsorship_type, display_order)
    VALUES ($1,$2,$3,$4,$5,$6) RETURNING *
  `, [tournament_id, name, logo_url || null, website_url || null,
      sponsorship_type || null, display_order || 0]);
  return result.rows[0];
};

const getSponsors = async (tournamentId) => {
  const result = await query(
    'SELECT * FROM sponsors WHERE tournament_id = $1 ORDER BY display_order ASC',
    [tournamentId]
  );
  return result.rows;
};

module.exports = {
  create, findAll, findById, update, updateStatus,
  addTeam, getTeams, findTeamById, updateTeamStatus, updateTeamPayment,
  createFixture, getFixtures, updateFixture,
  addSponsor, getSponsors,
};
