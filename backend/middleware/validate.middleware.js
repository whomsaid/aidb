const { validationResult } = require('express-validator');
const { error: errorResponse } = require('../utils/apiResponse');

/**
 * Runs after express-validator chains; short-circuits with a 422 if any failed.
 */
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  return errorResponse(res, {
    statusCode: 422,
    code: 'VALIDATION_ERROR',
    message: 'One or more fields are invalid',
    details: result.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

module.exports = { validate };
