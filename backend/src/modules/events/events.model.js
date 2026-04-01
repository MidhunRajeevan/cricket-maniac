const { query } = require('../../shared/config/database');

const create = async (data) => {
  const { title, description, event_type, venue, scheduled_at, ends_at,
          is_paid, ticket_price, max_attendees, banner_url, sponsors, created_by } = data;
  const result = await query(`
    INSERT INTO events
      (title, description, event_type, venue, scheduled_at, ends_at,
       is_paid, ticket_price, max_attendees, banner_url, sponsors, created_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING *
  `, [title, description || null, event_type || 'other', venue || null,
      scheduled_at, ends_at || null, is_paid || false, ticket_price || 0,
      max_attendees || null, banner_url || null, sponsors || null, created_by]);
  return result.rows[0];
};

const findAll = async (filters = {}) => {
  const conditions = [];
  const params = [];
  let idx = 1;
  if (filters.status) { conditions.push(`e.status = $${idx++}::event_status`); params.push(filters.status); }
  if (filters.event_type) { conditions.push(`e.event_type = $${idx++}::event_type`); params.push(filters.event_type); }
  if (filters.from) { conditions.push(`e.scheduled_at >= $${idx++}`); params.push(filters.from); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const page = parseInt(filters.page) || 1;
  const limit = parseInt(filters.limit) || 20;
  const offset = (page - 1) * limit;
  const result = await query(`
    SELECT e.*,
      (SELECT COUNT(*) FROM event_rsvp r WHERE r.event_id = e.id AND r.status = 'going') AS going_count,
      (SELECT COUNT(*) FROM event_rsvp r WHERE r.event_id = e.id) AS rsvp_count
    FROM events e ${where}
    ORDER BY e.scheduled_at ASC
    LIMIT $${idx++} OFFSET $${idx}
  `, [...params, limit, offset]);
  const countResult = await query(`SELECT COUNT(*) FROM events e ${where}`, params);
  return { events: result.rows, total: parseInt(countResult.rows[0].count), page, limit };
};

const findById = async (id) => {
  const result = await query(`
    SELECT e.*,
      (SELECT COUNT(*) FROM event_rsvp r WHERE r.event_id = e.id AND r.status = 'going') AS going_count,
      (SELECT COUNT(*) FROM event_rsvp r WHERE r.event_id = e.id) AS rsvp_count
    FROM events e WHERE e.id = $1
  `, [id]);
  return result.rows[0] || null;
};

const update = async (id, data) => {
  const allowed = ['title', 'description', 'event_type', 'venue', 'scheduled_at',
                   'ends_at', 'is_paid', 'ticket_price', 'max_attendees', 'banner_url', 'sponsors'];
  const fields = [];
  const values = [];
  let idx = 1;
  for (const key of allowed) {
    if (data[key] !== undefined) { fields.push(`${key} = $${idx++}`); values.push(data[key]); }
  }
  if (!fields.length) return findById(id);
  fields.push('updated_at = NOW()');
  values.push(id);
  const result = await query(`UPDATE events SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`, values);
  return result.rows[0];
};

const updateStatus = async (id, status) => {
  const result = await query(
    `UPDATE events SET status = $1::event_status, updated_at = NOW() WHERE id = $2 RETURNING *`,
    [status, id]
  );
  return result.rows[0];
};

const upsertRSVP = async (eventId, memberId, status, qrCode, ticketPaymentId) => {
  const result = await query(`
    INSERT INTO event_rsvp (event_id, member_id, status, qr_code, ticket_payment_id, ticket_paid)
    VALUES ($1, $2, $3::rsvp_status, $4, $5, $6)
    ON CONFLICT (event_id, member_id) DO UPDATE
      SET status = $3::rsvp_status,
          qr_code = COALESCE($4, event_rsvp.qr_code),
          ticket_payment_id = COALESCE($5, event_rsvp.ticket_payment_id),
          ticket_paid = COALESCE($6, event_rsvp.ticket_paid),
          updated_at = NOW()
    RETURNING *
  `, [eventId, memberId, status, qrCode || null, ticketPaymentId || null,
      status === 'going' && !ticketPaymentId ? true : false]);
  return result.rows[0];
};

const getRSVPs = async (eventId) => {
  const result = await query(`
    SELECT r.*, m.name, m.phone, m.photo_url, m.cricket_position
    FROM event_rsvp r
    JOIN members m ON m.id = r.member_id
    WHERE r.event_id = $1
    ORDER BY r.status, m.name ASC
  `, [eventId]);
  return result.rows;
};

const getMemberRSVP = async (eventId, memberId) => {
  const result = await query(
    'SELECT * FROM event_rsvp WHERE event_id = $1 AND member_id = $2',
    [eventId, memberId]
  );
  return result.rows[0] || null;
};

const checkIn = async (eventId, memberId) => {
  const result = await query(`
    UPDATE event_rsvp SET checked_in = TRUE, checked_in_at = NOW(), updated_at = NOW()
    WHERE event_id = $1 AND member_id = $2
    RETURNING *
  `, [eventId, memberId]);
  return result.rows[0];
};

const getAttendanceCount = async (eventId) => {
  const result = await query(`
    SELECT
      COUNT(*) FILTER (WHERE status = 'going') AS going,
      COUNT(*) FILTER (WHERE status = 'not_going') AS not_going,
      COUNT(*) FILTER (WHERE status = 'maybe') AS maybe,
      COUNT(*) FILTER (WHERE checked_in = TRUE) AS checked_in
    FROM event_rsvp WHERE event_id = $1
  `, [eventId]);
  return result.rows[0];
};

const getUpcomingEvents = async (limit = 5) => {
  const result = await query(`
    SELECT e.*,
      (SELECT COUNT(*) FROM event_rsvp r WHERE r.event_id = e.id AND r.status = 'going') AS going_count
    FROM events e
    WHERE e.status = 'upcoming' AND e.scheduled_at > NOW()
    ORDER BY e.scheduled_at ASC
    LIMIT $1
  `, [limit]);
  return result.rows;
};

module.exports = {
  create, findAll, findById, update, updateStatus,
  upsertRSVP, getRSVPs, getMemberRSVP, checkIn,
  getAttendanceCount, getUpcomingEvents,
};
