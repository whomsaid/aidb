const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const notificationService = require('../services/notification.service');

const list = asyncHandler(async (req, res) => {
  const rows = await notificationService.listForUser(req.user.id, {
    page: parseInt(req.query.page, 10) || 1,
    limit: parseInt(req.query.limit, 10) || 20,
  });
  return success(res, { data: rows });
});

const markRead = asyncHandler(async (req, res) => {
  await notificationService.markRead(req.params.id, req.user.id);
  return success(res, { data: { updated: true } });
});

module.exports = { list, markRead };
