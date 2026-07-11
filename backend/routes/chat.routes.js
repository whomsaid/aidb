const express = require('express');
const chatController = require('../controllers/chat.controller');
const validators = require('../validators/chat.validator');
const { validate } = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter.middleware');

const router = express.Router();

router.use(authenticate);

router.post('/conversations', validators.createConversation, validate, chatController.createConversation);
router.get('/conversations', validators.list, validate, chatController.listConversations);
router.get('/conversations/:id', validators.idParam, validate, chatController.getConversation);
router.delete('/conversations/:id', validators.idParam, validate, chatController.deleteConversation);

// Streaming reply — rate limited since each call is a real OpenAI request.
router.post(
  '/conversations/:id/messages',
  aiLimiter,
  validators.sendMessage,
  validate,
  chatController.streamMessage,
);

module.exports = router;
