const bcrypt = require('bcrypt');
const crypto = require('crypto');
const dayjsLikeExpiry = require('../utils/expiry.util');
const userRepository = require('../repositories/user.repository');
const refreshTokenRepository = require('../repositories/refreshToken.repository');
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require('../utils/jwt.util');
const AppError = require('../utils/AppError');
const env = require('../config/env');

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function issueTokens(user) {
  const payload = { sub: user.id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  return { accessToken, refreshToken };
}

async function register({ name, email, password }) {
  const existing = await userRepository.findByEmail(email);
  if (existing) {
    throw new AppError('An account with this email already exists', 409, 'EMAIL_TAKEN');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const user = await userRepository.create({ name, email, passwordHash });
  const tokens = await loginTokensForUser(user);
  return { user, ...tokens };
}

async function login({ email, password }) {
  const user = await userRepository.findByEmail(email);
  if (!user) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }
  const tokens = await loginTokensForUser(user);
  const { password_hash: _drop, ...safeUser } = user;
  return { user: safeUser, ...tokens };
}

async function loginTokensForUser(user) {
  const tokens = issueTokens(user);
  await refreshTokenRepository.create({
    userId: user.id,
    tokenHash: hashToken(tokens.refreshToken),
    expiresAt: dayjsLikeExpiry(env.jwt.refreshExpiresIn),
  });
  return tokens;
}

async function refresh(refreshToken) {
  if (!refreshToken) {
    throw new AppError('Refresh token missing', 401, 'NO_REFRESH_TOKEN');
  }
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(refreshToken);
  const stored = await refreshTokenRepository.findValidByHash(tokenHash);
  if (!stored) {
    throw new AppError('Refresh token has been revoked or expired', 401, 'INVALID_REFRESH_TOKEN');
  }

  // rotate: revoke old, issue new
  await refreshTokenRepository.revokeByHash(tokenHash);
  const user = await userRepository.findById(payload.sub);
  if (!user) {
    throw new AppError('User no longer exists', 401, 'INVALID_REFRESH_TOKEN');
  }
  const tokens = await loginTokensForUser(user);
  return { user, ...tokens };
}

async function logout(refreshToken) {
  if (!refreshToken) return;
  await refreshTokenRepository.revokeByHash(hashToken(refreshToken));
}

async function forgotPassword(email) {
  const user = await userRepository.findByEmail(email);
  // Do not reveal whether the email exists.
  if (!user) return { otpIssued: false };

  const otp = String(crypto.randomInt(100000, 999999));
  const otpHash = await bcrypt.hash(otp, env.bcryptSaltRounds);
  const expiresAt = dayjsLikeExpiry('10m');
  await userRepository.setResetOtp(user.id, otpHash, expiresAt);

  // In production, send `otp` via email/SMS provider here. Returned only for dev/testing.
  return { otpIssued: true, otp: env.nodeEnv === 'production' ? undefined : otp };
}

async function resetPassword({ email, otp, newPassword }) {
  const user = await userRepository.findByEmail(email);
  if (!user || !user.reset_otp_hash || !user.reset_otp_expires_at) {
    throw new AppError('Invalid or expired reset code', 400, 'INVALID_OTP');
  }
  if (new Date(user.reset_otp_expires_at) < new Date()) {
    throw new AppError('Reset code has expired', 400, 'OTP_EXPIRED');
  }
  const matches = await bcrypt.compare(otp, user.reset_otp_hash);
  if (!matches) {
    throw new AppError('Invalid reset code', 400, 'INVALID_OTP');
  }
  const passwordHash = await bcrypt.hash(newPassword, env.bcryptSaltRounds);
  await userRepository.updatePassword(user.id, passwordHash);
  await userRepository.clearResetOtp(user.id);
  await refreshTokenRepository.revokeAllForUser(user.id);
}

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword };
