/**
 * Converts a JWT-style duration string ("15m", "7d", "30d", "1h") into a JS Date
 * representing "now + duration". Avoids pulling in dayjs/moment for one calculation.
 */
const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

module.exports = function expiryFromDuration(duration) {
  const match = /^(\d+)([smhd])$/.exec(String(duration).trim());
  if (!match) {
    // Fallback: 15 minutes
    return new Date(Date.now() + 15 * 60 * 1000);
  }
  const [, amount, unit] = match;
  return new Date(Date.now() + parseInt(amount, 10) * UNIT_MS[unit]);
};
