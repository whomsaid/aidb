const { pool } = require('../config/db');
const logger = require('../utils/logger');

/**
 * FCM admin SDK is intentionally lazy-loaded so the server can boot and run
 * (tests, local dev without a service account) even if push isn't configured yet.
 */
let admin = null;
function getFirebaseAdmin() {
  if (admin) return admin;
  try {
    // eslint-disable-next-line global-require
    admin = require('firebase-admin');
    if (!admin.apps.length) {
      // eslint-disable-next-line global-require
      const serviceAccount = require(process.env.FCM_SERVICE_ACCOUNT_PATH || '../config/fcm-service-account.json');
      admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
    }
    return admin;
  } catch (err) {
    logger.warn(`FCM not configured: ${err.message}`);
    return null;
  }
}

async function createInApp(userId, { title, body, type = 'general' }) {
  const [result] = await pool.query(
    'INSERT INTO notifications (user_id, title, body, type) VALUES (:userId, :title, :body, :type)',
    { userId, title, body, type },
  );
  return result.insertId;
}

async function listForUser(userId, { page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const [rows] = await pool.query(
    'SELECT * FROM notifications WHERE user_id = :userId ORDER BY created_at DESC LIMIT :limit OFFSET :offset',
    { userId, limit, offset },
  );
  return rows;
}

async function markRead(id, userId) {
  await pool.query('UPDATE notifications SET is_read = TRUE WHERE id = :id AND user_id = :userId', { id, userId });
}

async function registerFcmToken(userId, token, deviceType) {
  await pool.query(
    `INSERT INTO fcm_tokens (user_id, token, device_type) VALUES (:userId, :token, :deviceType)
     ON DUPLICATE KEY UPDATE device_type = VALUES(device_type)`,
    { userId, token, deviceType },
  );
}

async function pushToUser(userId, { title, body, data = {} }) {
  const fcm = getFirebaseAdmin();
  if (!fcm) return { sent: false, reason: 'FCM not configured' };

  const [tokens] = await pool.query('SELECT token FROM fcm_tokens WHERE user_id = :userId', { userId });
  if (!tokens.length) return { sent: false, reason: 'No registered devices' };

  const message = {
    notification: { title, body },
    data,
    tokens: tokens.map((t) => t.token),
  };

  const response = await fcm.messaging().sendEachForMulticast(message);
  return { sent: true, successCount: response.successCount, failureCount: response.failureCount };
}

module.exports = { createInApp, listForUser, markRead, registerFcmToken, pushToUser };
