const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const notesService = require('../services/notes.service');

const list = asyncHandler(async (req, res) => {
  const { rows, meta } = await notesService.listNotes(req.user.id, req.query);
  return success(res, { data: rows, meta });
});

const getOne = asyncHandler(async (req, res) => {
  const note = await notesService.getNote(req.params.id, req.user.id);
  return success(res, { data: note });
});

const create = asyncHandler(async (req, res) => {
  const note = await notesService.createNote(req.user.id, req.body);
  return success(res, { statusCode: 201, data: note });
});

const update = asyncHandler(async (req, res) => {
  const note = await notesService.updateNote(req.params.id, req.user.id, req.body);
  return success(res, { data: note });
});

const remove = asyncHandler(async (req, res) => {
  await notesService.deleteNote(req.params.id, req.user.id);
  return success(res, { statusCode: 204, data: null });
});

const attach = asyncHandler(async (req, res) => {
  const attachment = await notesService.attachFile(req.params.id, req.user.id, req.file);
  return success(res, { statusCode: 201, data: attachment });
});

module.exports = { list, getOne, create, update, remove, attach };
