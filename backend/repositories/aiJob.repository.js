const { pool } = require('../config/db');

async function create({ userId, noteId, type, prompt }) {
  const [result] = await pool.query(
    `INSERT INTO ai_jobs (user_id, note_id, type, prompt, status)
     VALUES (:userId, :noteId, :type, :prompt, 'pending')`,
    { userId, noteId: noteId ?? null, type, prompt: prompt ?? null },
  );
  return findById(result.insertId, userId);
}

async function findById(id, userId) {
  const query = userId
    ? 'SELECT * FROM ai_jobs WHERE id = :id AND user_id = :userId'
    : 'SELECT * FROM ai_jobs WHERE id = :id';
  const [rows] = await pool.query(query, userId ? { id, userId } : { id });
  return rows[0] || null;
}

async function markProcessing(id) {
  await pool.query("UPDATE ai_jobs SET status = 'processing' WHERE id = :id", { id });
}

async function markDone(id, { result, inputTokens, outputTokens }) {
  await pool.query(
    `UPDATE ai_jobs SET status = 'done', result = :result, input_tokens = :inputTokens,
       output_tokens = :outputTokens, completed_at = NOW() WHERE id = :id`,
    { id, result: JSON.stringify(result), inputTokens: inputTokens || 0, outputTokens: outputTokens || 0 },
  );
}

async function markFailed(id, errorMessage) {
  await pool.query(
    "UPDATE ai_jobs SET status = 'failed', error_message = :errorMessage, completed_at = NOW() WHERE id = :id",
    { id, errorMessage: String(errorMessage).slice(0, 490) },
  );
}

async function usageReport({ from, to }) {
  const [rows] = await pool.query(
    `SELECT user_id, DATE(created_at) as day, COUNT(*) as job_count,
            SUM(input_tokens) as input_tokens, SUM(output_tokens) as output_tokens
     FROM ai_jobs
     WHERE created_at BETWEEN :from AND :to
     GROUP BY user_id, DATE(created_at)
     ORDER BY day DESC`,
    { from, to },
  );
  return rows;
}

module.exports = { create, findById, markProcessing, markDone, markFailed, usageReport };
