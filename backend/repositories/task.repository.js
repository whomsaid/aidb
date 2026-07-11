const { pool } = require('../config/db');

async function findById(id, userId) {
  const [rows] = await pool.query('SELECT * FROM tasks WHERE id = :id AND user_id = :userId', { id, userId });
  return rows[0] || null;
}

async function create({ userId, noteId, title, description, dueDate, priority }) {
  const [result] = await pool.query(
    `INSERT INTO tasks (user_id, note_id, title, description, due_date, priority)
     VALUES (:userId, :noteId, :title, :description, :dueDate, :priority)`,
    { userId, noteId: noteId ?? null, title, description: description ?? null, dueDate: dueDate ?? null, priority: priority || 'medium' },
  );
  return findById(result.insertId, userId);
}

async function update(id, userId, { title, description, dueDate, priority, status }) {
  await pool.query(
    `UPDATE tasks SET
       title = COALESCE(:title, title),
       description = COALESCE(:description, description),
       due_date = COALESCE(:dueDate, due_date),
       priority = COALESCE(:priority, priority),
       status = COALESCE(:status, status)
     WHERE id = :id AND user_id = :userId`,
    {
      id,
      userId,
      title: title ?? null,
      description: description ?? null,
      dueDate: dueDate ?? null,
      priority: priority ?? null,
      status: status ?? null,
    },
  );
  return findById(id, userId);
}

async function remove(id, userId) {
  const [result] = await pool.query('DELETE FROM tasks WHERE id = :id AND user_id = :userId', { id, userId });
  return result.affectedRows > 0;
}

async function list({ userId, page = 1, limit = 20, status, priority, dueBefore, sort = 'due_date:asc' }) {
  const offset = (page - 1) * limit;
  const whereClauses = ['user_id = :userId'];
  const params = { userId, limit, offset };

  if (status) {
    whereClauses.push('status = :status');
    params.status = status;
  }
  if (priority) {
    whereClauses.push('priority = :priority');
    params.priority = priority;
  }
  if (dueBefore) {
    whereClauses.push('due_date <= :dueBefore');
    params.dueBefore = dueBefore;
  }

  const [sortColumnRaw, sortDirRaw] = (sort || '').split(':');
  const allowedSort = new Set(['due_date', 'priority', 'created_at']);
  const column = allowedSort.has(sortColumnRaw) ? sortColumnRaw : 'due_date';
  const direction = sortDirRaw && sortDirRaw.toLowerCase() === 'desc' ? 'DESC' : 'ASC';

  const whereSQL = whereClauses.join(' AND ');
  const [rows] = await pool.query(
    `SELECT * FROM tasks WHERE ${whereSQL} ORDER BY ${column} ${direction} LIMIT :limit OFFSET :offset`,
    params,
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM tasks WHERE ${whereSQL}`, params);

  return { rows, total };
}

async function createManyFromAi(userId, noteId, tasks) {
  if (!tasks.length) return [];
  const values = tasks.map((t) => [userId, noteId, t.title, t.description || null, t.priority || 'medium']);
  const [result] = await pool.query(
    'INSERT INTO tasks (user_id, note_id, title, description, priority) VALUES ?',
    [values],
  );
  return result;
}

module.exports = { findById, create, update, remove, list, createManyFromAi };
