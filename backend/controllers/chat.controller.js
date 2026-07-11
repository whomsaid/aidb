const asyncHandler = require('../utils/asyncHandler');
const { success, error: errorResponse } = require('../utils/apiResponse');
const chatRepository = require('../repositories/chat.repository');
const chatService = require('../services/chat.service');
const logger = require('../utils/logger');

const createConversation = asyncHandler(async (req, res) => {
  const conversation = await chatRepository.createConversation(req.user.id, req.body.title);
  return success(res, { statusCode: 201, data: conversation });
});

const listConversations = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const { rows, total } = await chatRepository.listConversations(req.user.id, { page, limit });
  return success(res, { data: rows, meta: { page, limit, total } });
});

const getConversation = asyncHandler(async (req, res) => {
  const conversation = await chatRepository.getConversation(req.params.id, req.user.id);
  if (!conversation) {
    return errorResponse(res, { statusCode: 404, code: 'CONVERSATION_NOT_FOUND', message: 'Conversation not found' });
  }
  const messages = await chatRepository.listMessages(conversation.id);
  return success(res, { data: { ...conversation, messages } });
});

const deleteConversation = asyncHandler(async (req, res) => {
  const deleted = await chatRepository.deleteConversation(req.params.id, req.user.id);
  if (!deleted) {
    return errorResponse(res, { statusCode: 404, code: 'CONVERSATION_NOT_FOUND', message: 'Conversation not found' });
  }
  return success(res, { statusCode: 204, data: null });
});

/**
 * Server-Sent Events endpoint: streams the assistant's reply token-by-token.
 * Client usage (fetch/Dio/EventSource-style reader):
 *   POST /api/v1/chat/conversations/:id/messages  { content: "..." }
 *   Content-Type response: text/event-stream
 *   Each event: `data: {"delta":"..."}\n\n`  ... finishing with `data: {"done":true}\n\n`
 */
const streamMessage = async (req, res) => {
  let conversation;
  try {
    conversation = await chatRepository.getConversation(req.params.id, req.user.id);
  } catch (err) {
    logger.error(`streamMessage lookup failed: ${err.message}`);
    return errorResponse(res, { statusCode: 500, code: 'INTERNAL_ERROR', message: 'Something went wrong' });
  }
  if (!conversation) {
    return errorResponse(res, { statusCode: 404, code: 'CONVERSATION_NOT_FOUND', message: 'Conversation not found' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable nginx buffering for real-time streaming
  res.flushHeaders();

  // If the client disconnects mid-stream, stop writing (the underlying OpenAI
  // request will still finish server-side but no error is thrown to the client).
  let clientConnected = true;
  req.on('close', () => {
    clientConnected = false;
  });

  try {
    await chatService.streamReply({
      conversation,
      userId: req.user.id,
      content: req.body.content,
      onDelta: (delta) => {
        if (clientConnected) {
          res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
      },
    });
    if (clientConnected) {
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    }
  } catch (err) {
    logger.error(`streamMessage failed: ${err.message}`);
    if (clientConnected) {
      res.write(`data: ${JSON.stringify({ error: 'The assistant failed to respond. Please try again.' })}\n\n`);
      res.end();
    }
  }
};

module.exports = { createConversation, listConversations, getConversation, deleteConversation, streamMessage };
