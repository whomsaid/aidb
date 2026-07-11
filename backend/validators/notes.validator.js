const { body, param, query } = require('express-validator');

const create = [
  body('title').trim().isLength({ min: 1, max: 255 }).withMessage('Title is required (max 255 chars)'),
  body('content').optional().isString(),
];

const update = [
  param('id').isInt().withMessage('Invalid note id'),
  body('title').optional().trim().isLength({ min: 1, max: 255 }),
  body('content').optional().isString(),
  body('isPinned').optional().isBoolean(),
  body('isArchived').optional().isBoolean(),
];

const idParam = [param('id').isInt().withMessage('Invalid note id')];

const list = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('sort').optional().matches(/^(created_at|updated_at|title):(asc|desc)$/i),
];

module.exports = { create, update, idParam, list };
