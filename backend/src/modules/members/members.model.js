const { query } = require('../../shared/config/database');

const SAFE_COLUMNS = `id, name, email, phone, role, status, address, photo_url,
  cricket_position, batting_style, bowling_style, jersey_number,
  date_of_birth, emergency_contact, joined_at, approved_at, approved_by, created_at, updated_at`;

const findAll = async (filters = {}) => {
  const conditions = [];
  const params = [];
  let idx = 1;

  if (filters.status) {
    conditions.push(`status = $${idx++}`);
    params.push(filters.status);
  }
  if (filters.role) {
    conditions.push(`role = $${idx++}`);
    params.push(filters.role);
  }
  if (filters.cricket_position) {
    conditions.push(`cricket_position = $${idx++}`);
    params.push(filters.cricket_position);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 20;
  const offset = (page - 1) * limit;

  const result = await query(
    `SELECT ${SAFE_COLUMNS} FROM members ${where} ORDER BY created_at DESC LIMIT $${idx++} OFFSET $${idx}`,
    [...params, limit, offset]
  );

  const countResult = await query(`SELECT COUNT(*) FROM members ${where}`, params);

  return {
    members: result.rows,
    total: parseInt(countResult.rows[0].count),
    page,
    limit,
  };
};

const findById = async (id) => {
  const result = await query(
    `SELECT ${SAFE_COLUMNS} FROM members WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const update = async (id, data) => {
  const allowed = ['name', 'address', 'date_of_birth', 'cricket_position',
    'batting_style', 'bowling_style', 'jersey_number', 'emergency_contact', 'email'];
  const fields = [];
  const values = [];
  let idx = 1;

  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = $${idx++}`);
      values.push(data[key]);
    }
  }

  if (fields.length === 0) return findById(id);

  fields.push(`updated_at = NOW()`);
  values.push(id);

  const result = await query(
    `UPDATE members SET ${fields.join(', ')} WHERE id = $${idx} RETURNING ${SAFE_COLUMNS}`,
    values
  );
  return result.rows[0];
};

const updatePhoto = async (id, photoUrl) => {
  const result = await query(
    `UPDATE members SET photo_url = $1, updated_at = NOW() WHERE id = $2 RETURNING ${SAFE_COLUMNS}`,
    [photoUrl, id]
  );
  return result.rows[0];
};

const getPendingMembers = async () => {
  const result = await query(
    `SELECT ${SAFE_COLUMNS} FROM members WHERE status = 'pending' ORDER BY created_at ASC`
  );
  return result.rows;
};

const approveMember = async (id, adminId) => {
  const result = await query(
    `UPDATE members SET status = 'active', approved_by = $1, approved_at = NOW(), updated_at = NOW()
     WHERE id = $2 RETURNING ${SAFE_COLUMNS}`,
    [adminId, id]
  );
  return result.rows[0];
};

const rejectMember = async (id, adminId) => {
  const result = await query(
    `UPDATE members SET status = 'rejected', approved_by = $1, approved_at = NOW(), updated_at = NOW()
     WHERE id = $2 RETURNING ${SAFE_COLUMNS}`,
    [adminId, id]
  );
  return result.rows[0];
};

const getMemberStats = async () => {
  const result = await query(
    `SELECT
       COUNT(*) AS total,
       COUNT(*) FILTER (WHERE status = 'active') AS active,
       COUNT(*) FILTER (WHERE status = 'pending') AS pending,
       COUNT(*) FILTER (WHERE status = 'rejected') AS rejected
     FROM members`
  );
  return result.rows[0];
};

const suspendMember = async (id) => {
  const result = await query(
    `UPDATE members SET status = 'suspended', updated_at = NOW() WHERE id = $1 RETURNING ${SAFE_COLUMNS}`,
    [id]
  );
  return result.rows[0];
};

module.exports = {
  findAll,
  findById,
  update,
  updatePhoto,
  getPendingMembers,
  approveMember,
  rejectMember,
  getMemberStats,
  suspendMember,
};
