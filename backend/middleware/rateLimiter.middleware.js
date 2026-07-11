const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const authLimiter = rateLimit({
  windowMs: env.rateLimit.auth.windowMs,
  max: env.rateLimit.auth.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' },
  },
});

const aiLimiter = rateLimit({
  windowMs: env.rateLimit.ai.windowMs,
  max: env.rateLimit.ai.max,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? `user:${req.user.id}` : req.ip),
  message: {
    success: false,
    error: { code: 'AI_RATE_LIMITED', message: 'Too many AI requests. Please slow down.' },
  },
});

module.exports = { authLimiter, aiLimiter };
