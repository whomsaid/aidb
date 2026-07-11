const env = require('./env');

/**
 * Allowlist-based CORS. Falls back to allowing all origins only in development
 * when no explicit CLIENT_ORIGINS is configured (never in production).
 */
const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true); // mobile apps / curl / server-to-server
    if (env.clientOrigins.length === 0 && env.nodeEnv === 'development') {
      return callback(null, true);
    }
    if (env.clientOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

module.exports = corsOptions;
