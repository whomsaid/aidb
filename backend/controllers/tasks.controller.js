const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const tasksService = require('../services/tasks.service');

const list = asyncHandler(async (req, res) => {
  const { rows, meta } = await tasksService.listTasks(req.user.id, req.query);
  return success(res, { data: rows, meta });
});

const getOne = asyncHandler(async (req, res) => {
  const task = await tasksService.getTask(req.params.id, req.user.id);
  return success(res, { data: task });
});

const create = asyncHandler(async (req, res) => {
  const task = await tasksService.createTask(req.user.id, req.body);
  return success(res, { statusCode: 201, data: task });
});

const update = asyncHandler(async (req, res) => {
  const task = await tasksService.updateTask(req.params.id, req.user.id, req.body);
  return success(res, { data: task });
});

const remove = asyncHandler(async (req, res) => {
  await tasksService.deleteTask(req.params.id, req.user.id);
  return success(res, { statusCode: 204, data: null });
});

module.exports = { list, getOne, create, update, remove };
