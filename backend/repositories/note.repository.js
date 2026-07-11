const { pool } = require('../config/db');

const SORTABLE_COLUMNS = new Set(['created_at', 'updated_at', 'title']);

async function findById(id, userId) {
  const [rows] = await pool.query('SELECT * FROM notes WHERE id = :id AND user_id = :userId', { id, userId });
  return rows[0] || null;
}

async function create({ userId, title, content }) {
  const [result] = await pool.query(
    'INSERT INTO notes (user_id, title, content) VALUES (:userId, :title, :content)',
    { userId, title, content },
  );
  return findById(result.insertId, userId);
}

async function update(id, userId, { title, content, isPinned, isArchived }) {
  await pool.query(
    `UPDATE notes SET
       title = COALESCE(:title, title),
       content = COALESCE(:content, content),
       is_pinned = COALESCE(:isPinned, is_pinned),
       is_archived = COALESCE(:isArchived, is_archived)
     WHERE id = :id AND user_id = :userId`,
    {
      id,
      userId,
      title: title ?? null,
      content: content ?? null,
      isPinned: isPinned ?? null,
      isArchived: isArchived ?? null,
    },
  );
  return findById(id, userId);
}

async function remove(id, userId) {
  const [result] = await pool.query('DELETE FROM notes WHERE id = :id AND user_id = :userId', { id, userId });
  return result.affectedRows > 0;
}

/**
 * Paginated + searchable + sortable list of a user's notes.
 * q: full-text search against title/content
 * sort: e.g. "created_at:desc" (defaults to created_at:desc)
 */
async function paginate({ userId, page = 1, limit = 20, q = '', sort = 'created_at:desc', archived = false }) {
  const offset = (page - 1) * limit;
  const [sortColumn, sortDirRaw] = (sort || '').split(':');
  const column = SORTABLE_COLUMNS.has(sortColumn) ? sortColumn : 'created_at';
  const direction = sortDirRaw && sortDirRaw.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const whereClauses = ['user_id = :userId', 'is_archived = :archived'];
  const params = { userId, archived, limit, offset };

  if (q) {
    whereClauses.push('MATCH(title, content) AGAINST (:q IN NATURAL LANGUAGE MODE)');
    params.q = q;
  }

  const whereSQL = whereClauses.join(' AND ');

  const [rows] = await pool.query(
    `SELECT * FROM notes WHERE ${whereSQL} ORDER BY is_pinned DESC, ${column} ${direction} LIMIT :limit OFFSET :offset`,
    params,
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) as total FROM notes WHERE ${whereSQL}`, params);

  return { rows, total };
}

async function addAttachment({ noteId, filePath, mimeType, sizeBytes }) {
  const [result] = await pool.query(
    'INSERT INTO attachments (note_id, file_path, mime_type, size_bytes) VALUES (:noteId, :filePath, :mimeType, :sizeBytes)',
    { noteId, filePath, mimeType, sizeBytes },
  );
  return result.insertId;
}

async function listAttachments(noteId) {
  const [rows] = await pool.query('SELECT * FROM attachments WHERE note_id = :noteId', { noteId });
  return rows;
}

module.exports = { findById, create, update, remove, paginate, addAttachment, listAttachments };
