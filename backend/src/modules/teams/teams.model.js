const { query } = require('../../shared/config/database');

const findAll = async () => {
  const result = await query(`
    SELECT
      t.*,
      m.name AS owner_name,
      m.phone AS owner_phone,
      COUNT(DISTINCT tm.id) AS member_count
    FROM teams t
    LEFT JOIN members m ON m.id = t.owner_id
    LEFT JOIN team_members tm ON tm.team_id = t.id AND tm.season = '2024-25'
    GROUP BY t.id, m.name, m.phone
    ORDER BY t.name
  `);
  return result.rows;
};

const findById = async (id) => {
  const result = await query(`
    SELECT
      t.*,
      m.name AS owner_name,
      m.phone AS owner_phone
    FROM teams t
    LEFT JOIN members m ON m.id = t.owner_id
    WHERE t.id = $1
  `, [id]);
  return result.rows[0] || null;
};

const assignOwner = async (teamId, memberId) => {
  const result = await query(`
    UPDATE teams SET owner_id = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [memberId, teamId]);
  return result.rows[0];
};

const updateBudget = async (teamId, remainingBudget) => {
  const result = await query(`
    UPDATE teams SET remaining_budget = $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [remainingBudget, teamId]);
  return result.rows[0];
};

const getSquad = async (teamId, season = '2024-25') => {
  const result = await query(`
    SELECT
      tm.id AS team_member_id,
      tm.bid_price,
      tm.is_owner,
      tm.joined_at,
      m.id,
      m.name,
      m.phone,
      m.cricket_position,
      m.batting_style,
      m.bowling_style,
      m.jersey_number,
      m.photo_url
    FROM team_members tm
    JOIN members m ON m.id = tm.member_id
    WHERE tm.team_id = $1 AND tm.season = $2
    ORDER BY tm.is_owner DESC, m.name ASC
  `, [teamId, season]);
  return result.rows;
};

const addMemberToTeam = async (teamId, memberId, season, bidPrice, isOwner) => {
  const result = await query(`
    INSERT INTO team_members (team_id, member_id, season, bid_price, is_owner)
    VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (member_id, season) DO UPDATE
      SET team_id = $1, bid_price = $4, is_owner = $5
    RETURNING *
  `, [teamId, memberId, season, bidPrice || 0, isOwner || false]);
  return result.rows[0];
};

const update = async (teamId, data) => {
  const allowed = ['name', 'short_name', 'color', 'logo_url'];
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${idx++}`);
      values.push(data[key]);
    }
  }
  if (fields.length === 0) return findById(teamId);
  fields.push('updated_at = NOW()');
  values.push(teamId);
  const result = await query(`
    UPDATE teams SET ${fields.join(', ')}
    WHERE id = $${idx}
    RETURNING *
  `, values);
  return result.rows[0];
};

module.exports = {
  findAll,
  findById,
  assignOwner,
  updateBudget,
  getSquad,
  addMemberToTeam,
  update,
};
