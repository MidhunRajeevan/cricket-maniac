const { query } = require('../../shared/config/database');

const createCause = async (data) => {
  const { title, description, target_amount, beneficiary_name, beneficiary_details,
          banner_url, start_date, end_date, created_by } = data;
  const result = await query(`
    INSERT INTO charity_causes
      (title, description, target_amount, beneficiary_name, beneficiary_details,
       banner_url, start_date, end_date, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
    RETURNING *
  `, [title, description || null, target_amount || null,
      beneficiary_name || null, beneficiary_details || null,
      banner_url || null, start_date || null, end_date || null, created_by]);
  return result.rows[0];
};

const findAll = async (filters = {}) => {
  const conditions = [];
  const params = [];
  let idx = 1;
  if (filters.status) { conditions.push(`status = $${idx++}::charity_status`); params.push(filters.status); }
  if (filters.from) { conditions.push(`start_date >= $${idx++}`); params.push(filters.from); }
  if (filters.to) { conditions.push(`start_date <= $${idx++}`); params.push(filters.to); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 20;
  const offset = (page - 1) * limit;
  const result = await query(`
    SELECT *,
      CASE WHEN target_amount > 0
        THEN ROUND((collected_amount::numeric / target_amount) * 100, 1)
        ELSE NULL
      END AS progress_percent
    FROM charity_causes ${where}
    ORDER BY created_at DESC
    LIMIT $${idx++} OFFSET $${idx}
  `, [...params, limit, offset]);
  const countResult = await query(`SELECT COUNT(*) FROM charity_causes ${where}`, params);
  return { causes: result.rows, total: parseInt(countResult.rows[0].count), page, limit };
};

const findById = async (id) => {
  const result = await query(`
    SELECT *,
      CASE WHEN target_amount > 0
        THEN ROUND((collected_amount::numeric / target_amount) * 100, 1)
        ELSE NULL
      END AS progress_percent
    FROM charity_causes WHERE id = $1
  `, [id]);
  return result.rows[0] || null;
};

const update = async (id, data) => {
  const allowed = ['title', 'description', 'target_amount', 'end_date', 'banner_url', 'beneficiary_name', 'beneficiary_details'];
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) { fields.push(`${key} = $${idx++}`); values.push(data[key]); }
  }
  if (!fields.length) return findById(id);
  fields.push('updated_at = NOW()');
  values.push(id);
  const result = await query(`UPDATE charity_causes SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`, values);
  return result.rows[0];
};

const updateStatus = async (id, status) => {
  const extra = status === 'completed' ? ', completed_at = NOW()' : '';
  const result = await query(
    `UPDATE charity_causes SET status = $1::charity_status${extra}, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, id]
  );
  return result.rows[0];
};

const updateCollectedAmount = async (causeId, addAmount) => {
  const result = await query(`
    UPDATE charity_causes
    SET collected_amount = collected_amount + $1, updated_at = NOW()
    WHERE id = $2
    RETURNING *
  `, [addAmount, causeId]);
  return result.rows[0];
};

const addContribution = async (data) => {
  const { cause_id, member_id, amount, payment_id, note, is_anonymous } = data;
  const result = await query(`
    INSERT INTO charity_contributions (cause_id, member_id, amount, payment_id, note, is_anonymous)
    VALUES ($1,$2,$3,$4,$5,$6)
    RETURNING *
  `, [cause_id, member_id, amount, payment_id || null, note || null, is_anonymous || false]);
  return result.rows[0];
};

const getContributions = async (causeId) => {
  const result = await query(`
    SELECT cc.*,
      CASE WHEN cc.is_anonymous THEN 'Anonymous' ELSE m.name END AS contributor_name,
      CASE WHEN cc.is_anonymous THEN NULL ELSE m.phone END AS contributor_phone,
      m.photo_url
    FROM charity_contributions cc
    JOIN members m ON m.id = cc.member_id
    WHERE cc.cause_id = $1
    ORDER BY cc.contributed_at DESC
  `, [causeId]);
  return result.rows;
};

const getMemberContributions = async (memberId) => {
  const result = await query(`
    SELECT cc.*, c.title AS cause_title, c.status AS cause_status,
      c.target_amount, c.collected_amount
    FROM charity_contributions cc
    JOIN charity_causes c ON c.id = cc.cause_id
    WHERE cc.member_id = $1
    ORDER BY cc.contributed_at DESC
  `, [memberId]);
  return result.rows;
};

const getCauseSummary = async (causeId) => {
  const cause = await findById(causeId);
  if (!cause) return null;
  const contributions = await getContributions(causeId);
  const topContributors = await query(`
    SELECT
      CASE WHEN cc.is_anonymous THEN 'Anonymous' ELSE m.name END AS name,
      SUM(cc.amount) AS total
    FROM charity_contributions cc
    JOIN members m ON m.id = cc.member_id
    WHERE cc.cause_id = $1
    GROUP BY cc.is_anonymous, m.name, m.id
    ORDER BY total DESC
    LIMIT 3
  `, [causeId]);
  return { cause, contributions, topContributors: topContributors.rows };
};

const getTotalCharityStats = async () => {
  const result = await query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'active') AS active_causes,
      COUNT(*) FILTER (WHERE status = 'completed') AS completed_causes,
      COALESCE(SUM(collected_amount), 0) AS total_raised,
      COUNT(DISTINCT id) AS total_causes
    FROM charity_causes
  `);
  const topMember = await query(`
    SELECT
      CASE WHEN cc.is_anonymous THEN 'Anonymous' ELSE m.name END AS name,
      SUM(cc.amount) AS total_contributed
    FROM charity_contributions cc
    JOIN members m ON m.id = cc.member_id
    GROUP BY cc.is_anonymous, m.name, m.id
    ORDER BY total_contributed DESC
    LIMIT 1
  `);
  const totalContributors = await query(`SELECT COUNT(DISTINCT member_id) AS count FROM charity_contributions`);
  return {
    ...result.rows[0],
    most_generous_member: topMember.rows[0] || null,
    total_contributors: parseInt(totalContributors.rows[0].count),
  };
};

module.exports = {
  createCause, findAll, findById, update, updateStatus,
  updateCollectedAmount, addContribution, getContributions,
  getMemberContributions, getCauseSummary, getTotalCharityStats,
};
