const { body, param } = require('express-validator');

const noteIdParam = [param('id').isInt().withMessage('Invalid note id')];

const ask = [
  body('question').trim().isLength({ min: 3, max: 1000 }).withMessage('Question must be 3-1000 characters'),
  body('noteId').optional().isInt(),
];

const jobIdParam = [param('id').isInt().withMessage('Invalid job id')];

module.exports = { noteIdParam, ask, jobIdParam };
