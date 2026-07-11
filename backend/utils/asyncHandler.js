/**
 * Wraps an async Express handler so rejected promises are forwarded to next(),
 * where the centralized error middleware handles them.
 */
module.exports = function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
