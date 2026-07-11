const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const userRepository = require('../repositories/user.repository');
const aiJobRepository = require('../repositories/aiJob.repository');

const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const { rows, total } = await userRepository.paginate({ page, limit, q: req.query.q || '' });
  return success(res, { data: rows, meta: { page, limit, total } });
});

const aiUsageReport = asyncHandler(async (req, res) => {
  const to = req.query.to ? new Date(req.query.to) : new Date();
  const from = req.query.from ? new Date(req.query.from) : new Date(to.getTime() - 30 * 24 * 60 * 60 * 1000);
  const rows = await aiJobRepository.usageReport({ from, to });
  return success(res, { data: rows });
});

module.exports = { listUsers, aiUsageReport };
