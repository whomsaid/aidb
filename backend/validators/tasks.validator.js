const { body, param, query } = require('express-validator');

const create = [
  body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Title is required (max 255 chars)'),
  body('description').optional().isString(),
  body('noteId').optional().isInt(),
  body('dueDate').optional().isISO8601().withMessage('dueDate must be a valid date (YYYY-MM-DD)'),
  body('priority').optional().isIn(['low', 'medium', 'high']),
];

const update = [
  param('id').isInt().withMessage('Invalid task id'),
  body('title').optional().trim().isLength({ min: 1, max: 255 }),
  body('description').optional().isString(),
  body('dueDate').optional().isISO8601(),
  body('priority').optional().isIn(['low', 'medium', 'high']),
  body('status').optional().isIn(['pending', 'in_progress', 'done']),
];

const idParam = [param('id').isInt().withMessage('Invalid task id')];

const list = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('status').optional().isIn(['pending', 'in_progress', 'done']),
  query('priority').optional().isIn(['low', 'medium', 'high']),
];

module.exports = { create, update, idParam, list };
