const logger = require('../utils/logger');
const { error: errorResponse } = require('../utils/apiResponse');
const AppError = require('../utils/AppError');

/* eslint-disable no-unused-vars */
function errorMiddleware(err, req, res, next) {
  if (err instanceof AppError) {
    if (!err.statusCode || err.statusCode >= 500) {
      logger.error(`${err.code}: ${err.message}`, { stack: err.stack });
    }
    return errorResponse(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }

  // express-validator style / unexpected errors
  if (err.type === 'entity.too.large') {
    return errorResponse(res, { statusCode: 413, code: 'PAYLOAD_TOO_LARGE', message: 'Request body too large' });
  }

  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  return errorResponse(res, {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : err.message,
  });
}

function notFoundMiddleware(req, res) {
  return errorResponse(res, {
    statusCode: 404,
    code: 'ROUTE_NOT_FOUND',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
}

module.exports = { errorMiddleware, notFoundMiddleware };
