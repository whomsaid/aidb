const express = require('express');
const { param } = require('express-validator');
const notificationsController = require('../controllers/notifications.controller');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', notificationsController.list);
router.patch('/:id/read', [param('id').isInt()], validate, notificationsController.markRead);

module.exports = router;
