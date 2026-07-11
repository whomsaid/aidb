const { pool } = require('../config/db');

async function create({ userId, tokenHash, expiresAt }) {
  const [result] = await pool.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (:userId, :tokenHash, :expiresAt)',
    { userId, tokenHash, expiresAt },
  );
  return result.insertId;
}

async function findValidByHash(tokenHash) {
  const [rows] = await pool.query(
    `SELECT * FROM refresh_tokens
     WHERE token_hash = :tokenHash AND revoked = FALSE AND expires_at > NOW()`,
    { tokenHash },
  );
  return rows[0] || null;
}

async function revokeByHash(tokenHash) {
  await pool.query('UPDATE refresh_tokens SET revoked = TRUE WHERE token_hash = :tokenHash', { tokenHash });
}

async function revokeAllForUser(userId) {
  await pool.query('UPDATE refresh_tokens SET revoked = TRUE WHERE user_id = :userId', { userId });
}

module.exports = { create, findValidByHash, revokeByHash, revokeAllForUser };
