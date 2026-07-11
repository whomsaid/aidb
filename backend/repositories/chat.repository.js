const { pool } = require('../config/db');

async function createConversation(userId, title = 'New conversation') {
  const [result] = await pool.query(
    'INSERT INTO conversations (user_id, title) VALUES (:userId, :title)',
    { userId, title },
  );
  return getConversation(result.insertId, userId);
}

async function getConversation(id, userId) {
  const [rows] = await pool.query(
    'SELECT * FROM conversations WHERE id = :id AND user_id = :userId',
    { id, userId },
  );
  return rows[0] || null;
}

async function listConversations(userId, { page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const [rows] = await pool.query(
    'SELECT * FROM conversations WHERE user_id = :userId ORDER BY updated_at DESC LIMIT :limit OFFSET :offset',
    { userId, limit, offset },
  );
  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) as total FROM conversations WHERE user_id = :userId',
    { userId },
  );
  return { rows, total };
}

async function renameConversation(id, userId, title) {
  await pool.query(
    'UPDATE conversations SET title = :title WHERE id = :id AND user_id = :userId',
    { id, userId, title },
  );
}

async function touchConversation(id) {
  await pool.query('UPDATE conversations SET updated_at = NOW() WHERE id = :id', { id });
}

async function deleteConversation(id, userId) {
  const [result] = await pool.query(
    'DELETE FROM conversations WHERE id = :id AND user_id = :userId',
    { id, userId },
  );
  return result.affectedRows > 0;
}

async function addMessage(conversationId, role, content, tokens = 0) {
  const [result] = await pool.query(
    'INSERT INTO messages (conversation_id, role, content, tokens) VALUES (:conversationId, :role, :content, :tokens)',
    { conversationId, role, content, tokens },
  );
  return result.insertId;
}

async function listMessages(conversationId, { limit = 200 } = {}) {
  const [rows] = await pool.query(
    'SELECT * FROM messages WHERE conversation_id = :conversationId ORDER BY created_at ASC LIMIT :limit',
    { conversationId, limit },
  );
  return rows;
}

/**
 * Last N messages in chronological order, used to build the OpenAI context window
 * without sending an unbounded conversation history on every turn.
 */
async function recentMessages(conversationId, count = 20) {
  const [rows] = await pool.query(
    `SELECT * FROM (
       SELECT * FROM messages WHERE conversation_id = :conversationId
       ORDER BY created_at DESC LIMIT :count
     ) sub ORDER BY created_at ASC`,
    { conversationId, count },
  );
  return rows;
}

async function countMessages(conversationId) {
  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) as total FROM messages WHERE conversation_id = :conversationId',
    { conversationId },
  );
  return total;
}

module.exports = {
  createConversation,
  getConversation,
  listConversations,
  renameConversation,
  touchConversation,
  deleteConversation,
  addMessage,
  listMessages,
  recentMessages,
  countMessages,
};
