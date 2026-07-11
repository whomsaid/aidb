const express = require('express');
const aiController = require('../controllers/ai.controller');
const validators = require('../validators/ai.validator');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

router.use(authenticate, aiLimiter);

router.post('/notes/:id/summarize', validators.noteIdParam, validate, aiController.summarize);
router.post('/notes/:id/extract-tasks', validators.noteIdParam, validate, aiController.extractTasks);
router.post('/ask', validators.ask, validate, aiController.ask);
router.get('/jobs/:id', validators.jobIdParam, validate, aiController.getJob);

module.exports = router;
