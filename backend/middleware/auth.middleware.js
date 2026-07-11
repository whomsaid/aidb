const { verifyAccessToken } = require('../utils/jwt.util');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Verifies the Bearer access token and attaches { id, role } to req.user.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    throw new AppError('Authentication token missing', 401, 'NO_TOKEN');
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch (err) {
    throw new AppError('Invalid or expired token', 401, 'INVALID_TOKEN');
  }
});

module.exports = { authenticate };
