require('dotenv').config();

const required = [
  'DB_HOST',
  'DB_USER',
  'DB_PASSWORD',
  'DB_NAME',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'OPENAI_API_KEY',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length && process.env.NODE_ENV !== 'test') {
  // eslint-disable-next-line no-console
  console.warn(`[env] Missing recommended environment variables: ${missing.join(', ')}`);
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  clientOrigins: (process.env.CLIENT_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean),

  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT, 10) || 10,
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  },

  bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS, 10) || 12,

  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  },

  upload: {
    maxFileSizeBytes: (parseInt(process.env.UPLOAD_MAX_FILE_SIZE_MB, 10) || 10) * 1024 * 1024,
    dir: process.env.UPLOAD_DIR || 'uploads',
  },

  rateLimit: {
    auth: {
      windowMs: (parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MIN, 10) || 15) * 60 * 1000,
      max: parseInt(process.env.AUTH_RATE_LIMIT_MAX, 10) || 20,
    },
    ai: {
      windowMs: (parseInt(process.env.AI_RATE_LIMIT_WINDOW_MIN, 10) || 1) * 60 * 1000,
      max: parseInt(process.env.AI_RATE_LIMIT_MAX, 10) || 10,
    },
  },
};
