/**
 * Standard success/error envelopes so every endpoint returns a predictable shape:
 * { success, data, meta? } or { success, error: { code, message, details? } }
 */
function success(res, { statusCode = 200, data = null, meta = null } = {}) {
  const body = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

function error(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Something went wrong', details = null } = {}) {
  const body = { success: false, error: { code, message } };
  if (details) body.error.details = details;
  return res.status(statusCode).json(body);
}

module.exports = { success, error };
