const { pool } = require('../config/db');

const BASE_FIELDS = 'id, name, email, role, avatar_url, is_verified, created_at, updated_at';

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${BASE_FIELDS} FROM users WHERE id = :id`, { id });
  return rows[0] || null;
}

async function findByEmail(email) {
  const [rows] = await pool.query('SELECT * FROM users WHERE email = :email', { email });
  return rows[0] || null;
}

async function create({ name, email, passwordHash }) {
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :passwordHash)',
    { name, email, passwordHash },
  );
  return findById(result.insertId);
}

async function updateProfile(id, { name, avatarUrl }) {
  await pool.query(
    `UPDATE users SET
       name = COALESCE(:name, name),
       avatar_url = COALESCE(:avatarUrl, avatar_url)
     WHERE id = :id`,
    { id, name: name ?? null, avatarUrl: avatarUrl ?? null },
  );
  return findById(id);
}

async function updatePassword(id, passwordHash) {
  await pool.query('UPDATE users SET password_hash = :passwordHash WHERE id = :id', { id, passwordHash });
}

async function setResetOtp(id, otpHash, expiresAt) {
  await pool.query(
    'UPDATE users SET reset_otp_hash = :otpHash, reset_otp_expires_at = :expiresAt WHERE id = :id',
    { id, otpHash, expiresAt },
  );
}

async function clearResetOtp(id) {
  await pool.query('UPDATE users SET reset_otp_hash = NULL, reset_otp_expires_at = NULL WHERE id = :id', { id });
}

async function paginate({ page = 1, limit = 20, q = '' }) {
  const offset = (page - 1) * limit;
  const searchClause = q ? 'WHERE name LIKE :q OR email LIKE :q' : '';
  const params = q ? { q: `%${q}%`, limit, offset } : { limit, offset };

  const [rows] = await pool.query(
    `SELECT ${BASE_FIELDS} FROM users ${searchClause} ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
    params,
  );
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) as total FROM users ${searchClause}`,
    q ? { q: `%${q}%` } : {},
  );
  return { rows, total };
}

module.exports = {
  findById,
  findByEmail,
  create,
  updateProfile,
  updatePassword,
  setResetOtp,
  clearResetOtp,
  paginate,
};
