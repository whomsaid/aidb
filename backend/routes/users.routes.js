const express = require('express');
const usersController = require('../controllers/users.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { upload } = require('../config/multer');

const router = express.Router();

router.use(authenticate);

router.get('/me', usersController.me);
router.patch('/me', upload.single('avatar'), usersController.updateMe);
router.post('/me/fcm-token', usersController.registerFcmToken);

module.exports = router;
