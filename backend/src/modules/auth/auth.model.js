const { query } = require('../../shared/config/database');

const findByPhone = async (phone) => {
  const result = await query('SELECT * FROM members WHERE phone = $1', [phone]);
  return result.rows[0] || null;
};

const findByEmail = async (email) => {
  const result = await query('SELECT * FROM members WHERE email = $1', [email]);
  return result.rows[0] || null;
};

const findById = async (id) => {
  const result = await query('SELECT * FROM members WHERE id = $1', [id]);
  return result.rows[0] || null;
};

const create = async (memberData) => {
  const { name, phone, email, password_hash, role, status, address, cricket_position } = memberData;
  const result = await query(
    `INSERT INTO members (name, phone, email, password_hash, role, status, address, cricket_position)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, name, phone, email, role, status, address, cricket_position, created_at`,
    [name, phone, email || null, password_hash, role || 'member', status || 'pending', address || null, cricket_position || null]
  );
  return result.rows[0];
};

const updateStatus = async (id, status, approvedBy = null) => {
  const result = await query(
    `UPDATE members SET status = $1, approved_by = $2, approved_at = $3, updated_at = NOW()
     WHERE id = $4
     RETURNING id, name, phone, role, status, approved_at`,
    [status, approvedBy, approvedBy ? new Date() : null, id]
  );
  return result.rows[0];
};

const updatePassword = async (id, passwordHash) => {
  await query('UPDATE members SET password_hash = $1, updated_at = NOW() WHERE id = $2', [passwordHash, id]);
};

const createOtp = async (phone, otpCode, expiresAt) => {
  await query(
    'INSERT INTO otps (phone, otp_code, expires_at) VALUES ($1, $2, $3)',
    [phone, otpCode, expiresAt]
  );
};

const findValidOtp = async (phone, otpCode) => {
  const result = await query(
    `SELECT * FROM otps
     WHERE phone = $1 AND otp_code = $2 AND verified = FALSE AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [phone, otpCode]
  );
  return result.rows[0] || null;
};

const findVerifiedOtp = async (phone) => {
  const result = await query(
    `SELECT * FROM otps
     WHERE phone = $1 AND verified = TRUE AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [phone]
  );
  return result.rows[0] || null;
};

const markOtpVerified = async (id) => {
  await query('UPDATE otps SET verified = TRUE WHERE id = $1', [id]);
};

const saveRefreshToken = async (memberId, token, expiresAt) => {
  await query(
    'INSERT INTO refresh_tokens (member_id, token, expires_at) VALUES ($1, $2, $3)',
    [memberId, token, expiresAt]
  );
};

const findRefreshToken = async (token) => {
  const result = await query(
    'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
    [token]
  );
  return result.rows[0] || null;
};

const deleteRefreshToken = async (token) => {
  await query('DELETE FROM refresh_tokens WHERE token = $1', [token]);
};

module.exports = {
  findByPhone,
  findByEmail,
  findById,
  create,
  updateStatus,
  updatePassword,
  createOtp,
  findValidOtp,
  findVerifiedOtp,
  markOtpVerified,
  saveRefreshToken,
  findRefreshToken,
  deleteRefreshToken,
};
