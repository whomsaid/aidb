const { body, param, query } = require('express-validator');

const createConversation = [
  body('title').optional().trim().isLength({ min: 1, max: 255 }),
];

const idParam = [param('id').isInt().withMessage('Invalid conversation id')];

const sendMessage = [
  param('id').isInt().withMessage('Invalid conversation id'),
  body('content').trim().isLength({ min: 1, max: 4000 }).withMessage('Message must be 1-4000 characters'),
];

const list = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = { createConversation, idParam, sendMessage, list };
