const { query } = require('../../shared/config/database');
const logger = require('../../shared/utils/logger');

const registerGuestPlayer = async (data) => {
  const { name, phone, cricket_position, batting_style, bowling_style, photo_url } = data;
  if (!name || !phone || !cricket_position) {
    throw { statusCode: 400, message: 'name, phone and cricket_position are required' };
  }

  const existing = await query('SELECT id FROM guest_players WHERE phone = $1', [phone]);
  if (existing.rows.length > 0) {
    throw { statusCode: 409, message: 'A guest player with this phone number already exists' };
  }

  const result = await query(
    `INSERT INTO guest_players
       (name, phone, cricket_position, batting_style, bowling_style, photo_url, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending')
     RETURNING *`,
    [name, phone, cricket_position, batting_style || null, bowling_style || null, photo_url || null]
  );

  const guest = result.rows[0];
  logger.info(`Guest player registered: ${guest.name} (${guest.phone}) — pending admin approval`);
  console.log(`[NOTIFY ADMIN] New guest player registration: ${guest.name}, phone: ${guest.phone}`);
  return guest;
};

const approveGuestPlayer = async (guestPlayerId, adminId) => {
  const existing = await query('SELECT * FROM guest_players WHERE id = $1', [guestPlayerId]);
  if (existing.rows.length === 0) throw { statusCode: 404, message: 'Guest player not found' };

  const result = await query(
    `UPDATE guest_players
     SET status = 'active', approved_by = $1, approved_at = NOW(), updated_at = NOW()
     WHERE id = $2
     RETURNING *`,
    [adminId, guestPlayerId]
  );

  logger.info(`Guest player ${guestPlayerId} approved by admin ${adminId}`);
  return result.rows[0];
};

const rejectGuestPlayer = async (guestPlayerId, adminId) => {
  const existing = await query('SELECT * FROM guest_players WHERE id = $1', [guestPlayerId]);
  if (existing.rows.length === 0) throw { statusCode: 404, message: 'Guest player not found' };

  const result = await query(
    `UPDATE guest_players
     SET status = 'rejected', updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [guestPlayerId]
  );

  logger.info(`Guest player ${guestPlayerId} rejected by admin ${adminId}`);
  return result.rows[0];
};

const getAllGuestPlayers = async (filters = {}) => {
  let sql = `
    SELECT gp.*,
      m.name AS approved_by_name,
      (
        SELECT json_agg(json_build_object(
          'auction_id', ae.auction_id,
          'player_type', ae.player_type,
          'fee_paid', ae.fee_paid,
          'enrolled_at', ae.enrolled_at
        ))
        FROM auction_enrollments ae
        WHERE ae.guest_player_id = gp.id
      ) AS enrollment_history
    FROM guest_players gp
    LEFT JOIN members m ON m.id = gp.approved_by
  `;
  const params = [];
  if (filters.status) {
    params.push(filters.status);
    sql += ` WHERE gp.status = $${params.length}`;
  }
  sql += ' ORDER BY gp.created_at DESC';

  const result = await query(sql, params);
  return result.rows;
};

const getGuestPlayer = async (guestPlayerId) => {
  const result = await query(
    `SELECT gp.*,
       m.name AS approved_by_name,
       (
         SELECT json_agg(json_build_object(
           'auction_id', ae.auction_id,
           'season', a.season,
           'player_type', ae.player_type,
           'enrollment_fee', ae.enrollment_fee,
           'fee_paid', ae.fee_paid,
           'enrolled_at', ae.enrolled_at
         ))
         FROM auction_enrollments ae
         JOIN auctions a ON a.id = ae.auction_id
         WHERE ae.guest_player_id = gp.id
       ) AS enrollment_history
     FROM guest_players gp
     LEFT JOIN members m ON m.id = gp.approved_by
     WHERE gp.id = $1`,
    [guestPlayerId]
  );
  if (result.rows.length === 0) throw { statusCode: 404, message: 'Guest player not found' };
  return result.rows[0];
};

module.exports = {
  registerGuestPlayer,
  approveGuestPlayer,
  rejectGuestPlayer,
  getAllGuestPlayers,
  getGuestPlayer,
};
