const { query } = require('../../shared/config/database');

// ─── DUES ──────────────────────────────────────────────────────────────────

const createDue = async (memberId, title, amount, dueDate, month, year, createdBy) => {
  const result = await query(`
    INSERT INTO dues (member_id, title, amount, due_date, month, year, created_by)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `, [memberId, title, amount, dueDate, month, year, createdBy]);
  return result.rows[0];
};

const findDueById = async (id) => {
  const result = await query('SELECT * FROM dues WHERE id = $1', [id]);
  return result.rows[0] || null;
};

const findDuesByMember = async (memberId) => {
  const result = await query(`
    SELECT d.*, m.name AS member_name
    FROM dues d
    JOIN members m ON m.id = d.member_id
    WHERE d.member_id = $1
    ORDER BY d.due_date DESC
  `, [memberId]);
  return result.rows;
};

const findAllDues = async (filters = {}) => {
  const conditions = [];
  const params = [];
  let idx = 1;

  if (filters.status) { conditions.push(`d.status = $${idx++}`); params.push(filters.status); }
  if (filters.month) { conditions.push(`d.month = $${idx++}`); params.push(filters.month); }
  if (filters.year) { conditions.push(`d.year = $${idx++}`); params.push(parseInt(filters.year)); }
  if (filters.member_id) { conditions.push(`d.member_id = $${idx++}`); params.push(filters.member_id); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 20;
  const offset = (page - 1) * limit;

  const result = await query(`
    SELECT d.*, m.name AS member_name, m.phone AS member_phone
    FROM dues d
    JOIN members m ON m.id = d.member_id
    ${where}
    ORDER BY d.due_date DESC
    LIMIT $${idx++} OFFSET $${idx}
  `, [...params, limit, offset]);

  const countResult = await query(`SELECT COUNT(*) FROM dues d ${where}`, params);

  return {
    dues: result.rows,
    total: parseInt(countResult.rows[0].count),
    page,
    limit,
  };
};

const updateDueStatus = async (id, status, extra = {}) => {
  const result = await query(`
    UPDATE dues SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *
  `, [status, id]);
  return result.rows[0];
};

const waiveDue = async (id, waivedBy, reason) => {
  const result = await query(`
    UPDATE dues SET status = 'waived', waived_by = $1, waived_reason = $2, updated_at = NOW()
    WHERE id = $3 RETURNING *
  `, [waivedBy, reason, id]);
  return result.rows[0];
};

const markOverdueDues = async () => {
  const result = await query(`
    UPDATE dues SET status = 'overdue', updated_at = NOW()
    WHERE status = 'pending' AND due_date < CURRENT_DATE
    RETURNING id
  `);
  return result.rowCount;
};

// ─── PAYMENTS ──────────────────────────────────────────────────────────────

const createPayment = async (data) => {
  const {
    memberId, paymentType, amount, razorpayOrderId,
    referenceId, referenceType, description
  } = data;
  const result = await query(`
    INSERT INTO payments
      (member_id, payment_type, amount, razorpay_order_id,
       reference_id, reference_type, description, status)
    VALUES ($1, $2, $3, $4, $5, $6, $7, 'created')
    RETURNING *
  `, [memberId, paymentType, amount, razorpayOrderId,
      referenceId || null, referenceType || null, description || null]);
  return result.rows[0];
};

const findPaymentById = async (id) => {
  const result = await query('SELECT * FROM payments WHERE id = $1', [id]);
  return result.rows[0] || null;
};

const findByRazorpayOrderId = async (orderId) => {
  const result = await query('SELECT * FROM payments WHERE razorpay_order_id = $1', [orderId]);
  return result.rows[0] || null;
};

const findPaymentsByMember = async (memberId, filters = {}) => {
  const result = await query(`
    SELECT p.*,
      CASE WHEN p.reference_type = 'due' THEN d.title ELSE NULL END AS reference_title
    FROM payments p
    LEFT JOIN dues d ON d.id = p.reference_id AND p.reference_type = 'due'
    WHERE p.member_id = $1
    ORDER BY p.created_at DESC
    LIMIT 50
  `, [memberId]);
  return result.rows;
};

const updatePaymentStatus = async (id, status, razorpayData = {}) => {
  const { razorpayPaymentId, razorpaySignature } = razorpayData;
  const result = await query(`
    UPDATE payments SET
      status = $1::payment_status,
      razorpay_payment_id = COALESCE($2, razorpay_payment_id),
      razorpay_signature = COALESCE($3, razorpay_signature),
      paid_at = CASE WHEN $1 = 'paid' THEN NOW() ELSE paid_at END,
      updated_at = NOW()
    WHERE id = $4
    RETURNING *
  `, [status, razorpayPaymentId || null, razorpaySignature || null, id]);
  return result.rows[0];
};

const getFinancialSummary = async () => {
  const summaryResult = await query('SELECT * FROM financial_summary');
  const byTypeResult = await query(`
    SELECT payment_type,
      COUNT(*) AS count,
      COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS collected
    FROM payments
    GROUP BY payment_type
  `);
  const pendingMembersResult = await query(`
    SELECT m.name, m.phone, COUNT(d.id) AS pending_count, SUM(d.amount) AS total_owed
    FROM dues d
    JOIN members m ON m.id = d.member_id
    WHERE d.status IN ('pending', 'overdue')
    GROUP BY m.id, m.name, m.phone
    ORDER BY total_owed DESC
    LIMIT 5
  `);
  return {
    summary: summaryResult.rows[0],
    byType: byTypeResult.rows,
    topPendingMembers: pendingMembersResult.rows,
  };
};

const getMemberPaymentSummary = async (memberId) => {
  const result = await query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'paid') AS paid_count,
      COALESCE(SUM(amount) FILTER (WHERE status = 'paid'), 0) AS total_paid,
      COUNT(*) FILTER (WHERE status IN ('pending', 'created')) AS pending_count,
      COALESCE(SUM(amount) FILTER (WHERE status IN ('pending', 'created')), 0) AS total_pending
    FROM payments WHERE member_id = $1
  `, [memberId]);
  return result.rows[0];
};

const getMonthlyCollected = async (month, year) => {
  const result = await query(`
    SELECT COALESCE(SUM(amount), 0) AS collected
    FROM payments
    WHERE status = 'paid'
      AND EXTRACT(MONTH FROM paid_at) = $1
      AND EXTRACT(YEAR FROM paid_at) = $2
  `, [month, year]);
  return result.rows[0].collected;
};

module.exports = {
  createDue, findDueById, findDuesByMember, findAllDues,
  updateDueStatus, waiveDue, markOverdueDues,
  createPayment, findPaymentById, findByRazorpayOrderId,
  findPaymentsByMember, updatePaymentStatus,
  getFinancialSummary, getMemberPaymentSummary, getMonthlyCollected,
};
