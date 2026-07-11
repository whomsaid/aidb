const express = require('express');
const adminController = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/rbac.middleware');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/users', adminController.listUsers);
router.get('/reports/ai-usage', adminController.aiUsageReport);

module.exports = router;
