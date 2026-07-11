const noteRepository = require('../repositories/note.repository');
const AppError = require('../utils/AppError');

async function listNotes(userId, query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const { rows, total } = await noteRepository.paginate({
    userId,
    page,
    limit,
    q: query.q || '',
    sort: query.sort || 'created_at:desc',
    archived: query.archived === 'true',
  });
  return { rows, meta: { page, limit, total } };
}

async function getNote(id, userId) {
  const note = await noteRepository.findById(id, userId);
  if (!note) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
  note.attachments = await noteRepository.listAttachments(id);
  return note;
}

async function createNote(userId, { title, content }) {
  return noteRepository.create({ userId, title, content });
}

async function updateNote(id, userId, updates) {
  const existing = await noteRepository.findById(id, userId);
  if (!existing) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
  return noteRepository.update(id, userId, updates);
}

async function deleteNote(id, userId) {
  const deleted = await noteRepository.remove(id, userId);
  if (!deleted) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
}

async function attachFile(noteId, userId, file) {
  const note = await noteRepository.findById(noteId, userId);
  if (!note) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
  const attachmentId = await noteRepository.addAttachment({
    noteId,
    filePath: file.path,
    mimeType: file.mimetype,
    sizeBytes: file.size,
  });
  return { id: attachmentId, filePath: file.path, mimeType: file.mimetype, sizeBytes: file.size };
}

module.exports = { listNotes, getNote, createNote, updateNote, deleteNote, attachFile };
