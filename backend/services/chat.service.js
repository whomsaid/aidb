const OpenAI = require('openai');
const env = require('../config/env');
const logger = require('../utils/logger');
const chatRepository = require('../repositories/chat.repository');

const client = new OpenAI({ apiKey: env.openai.apiKey });

const SYSTEM_PROMPT =
  'You are a helpful, friendly general-purpose assistant inside a productivity app. '
  + 'You can help with anything the user asks — answering questions, writing, planning, '
  + 'coding, brainstorming, and everyday tasks. Keep answers clear and to the point. '
  + 'You are separate from the user\'s notes/tasks features and do not have access to them.';

const CONTEXT_WINDOW_MESSAGES = 20; // last N turns sent to the model, keeps token usage bounded

/**
 * Streams a reply to a user's message within a conversation.
 * Saves the user message immediately, streams assistant tokens via onDelta(),
 * then persists the full assistant message once the stream completes.
 *
 * @param {object} params
 * @param {object} params.conversation - already-verified conversation row (ownership checked by caller)
 * @param {number} params.userId
 * @param {string} params.content - the user's new message
 * @param {(delta: string) => void} params.onDelta - called for each streamed text chunk
 * @returns {Promise<{ assistantMessage: string, usage: object }>}
 */
async function streamReply({ conversation, userId, content, onDelta }) {
  await chatRepository.addMessage(conversation.id, 'user', content);

  // Auto-title the conversation from the first user message so the list view
  // doesn't show "New conversation" forever — no extra API call needed.
  const messageCount = await chatRepository.countMessages(conversation.id);
  if (messageCount === 1 && conversation.title === 'New conversation') {
    const title = content.trim().slice(0, 60) + (content.length > 60 ? '…' : '');
    await chatRepository.renameConversation(conversation.id, userId, title);
  }

  const history = await chatRepository.recentMessages(conversation.id, CONTEXT_WINDOW_MESSAGES);
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];

  let fullText = '';
  let usage = null;

  try {
    const stream = await client.chat.completions.create({
      model: env.openai.model,
      messages,
      stream: true,
      stream_options: { include_usage: true },
    });

    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        fullText += delta;
        onDelta(delta);
      }
      if (chunk.usage) {
        usage = chunk.usage;
      }
    }
  } catch (err) {
    logger.error(`Chat stream error (conversation ${conversation.id}): ${err.message}`);
    throw err;
  }

  await chatRepository.addMessage(conversation.id, 'assistant', fullText, usage?.completion_tokens || 0);
  await chatRepository.touchConversation(conversation.id);

  return { assistantMessage: fullText, usage };
}

module.exports = { streamReply };
