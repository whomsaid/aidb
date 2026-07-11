const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const userRepository = require('../repositories/user.repository');
const notificationService = require('../services/notification.service');

const me = asyncHandler(async (req, res) => {
  const user = await userRepository.findById(req.user.id);
  return success(res, { data: user });
});

const updateMe = asyncHandler(async (req, res) => {
  const avatarUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
  const user = await userRepository.updateProfile(req.user.id, {
    name: req.body.name,
    avatarUrl,
  });
  return success(res, { data: user });
});

const registerFcmToken = asyncHandler(async (req, res) => {
  await notificationService.registerFcmToken(req.user.id, req.body.token, req.body.deviceType);
  return success(res, { data: { registered: true } });
});

module.exports = { me, updateMe, registerFcmToken };
