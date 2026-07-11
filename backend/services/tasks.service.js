const taskRepository = require('../repositories/task.repository');
const AppError = require('../utils/AppError');

async function listTasks(userId, query) {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
  const { rows, total } = await taskRepository.list({
    userId,
    page,
    limit,
    status: query.status,
    priority: query.priority,
    dueBefore: query.dueBefore,
    sort: query.sort || 'due_date:asc',
  });
  return { rows, meta: { page, limit, total } };
}

async function getTask(id, userId) {
  const task = await taskRepository.findById(id, userId);
  if (!task) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  return task;
}

async function createTask(userId, payload) {
  return taskRepository.create({ userId, ...payload });
}

async function updateTask(id, userId, updates) {
  const existing = await taskRepository.findById(id, userId);
  if (!existing) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
  return taskRepository.update(id, userId, updates);
}

async function deleteTask(id, userId) {
  const deleted = await taskRepository.remove(id, userId);
  if (!deleted) throw new AppError('Task not found', 404, 'TASK_NOT_FOUND');
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask };
