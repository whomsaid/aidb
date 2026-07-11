const OpenAI = require('openai');
const env = require('../config/env');
const logger = require('../utils/logger');
const AppError = require('../utils/AppError');
const noteRepository = require('../repositories/note.repository');
const taskRepository = require('../repositories/task.repository');
const aiJobRepository = require('../repositories/aiJob.repository');
const socketBus = require('../utils/socketBus');

const client = new OpenAI({ apiKey: env.openai.apiKey });

const SYSTEM_PROMPTS = {
  summarize:
    'You are a concise note-summarization assistant. Summarize the note in 3-5 sentences, '
    + 'preserving key facts, decisions, and names. Do not invent information not present in the note.',
  extract_tasks:
    'You extract actionable to-do items from a note. Respond ONLY with a JSON array of objects '
    + '{"title": string, "description": string|null, "priority": "low"|"medium"|"high"}. '
    + 'If there are no clear action items, return an empty array. Do not include any text outside the JSON array.',
  ask:
    'You answer the user\'s question using ONLY the note content provided as context. '
    + 'If the answer is not contained in the notes, say so clearly rather than guessing.',
};

/**
 * Enqueues an AI job and returns immediately with { jobId, status: 'pending' }.
 * The actual OpenAI call happens in processJob (called by a worker/queue consumer,
 * or inline right after enqueue for simple deployments without a separate worker process).
 */
async function enqueueJob({ userId, noteId, type, prompt }) {
  if (!SYSTEM_PROMPTS[type]) {
    throw new AppError(`Unknown AI job type: ${type}`, 400, 'INVALID_AI_JOB_TYPE');
  }
  const job = await aiJobRepository.create({ userId, noteId, type, prompt });

  // Fire-and-forget processing; errors are captured on the job record, not thrown here,
  // since the HTTP response has already returned 202 with the job id.
  processJob(job.id).catch((err) => logger.error(`AI job ${job.id} failed unexpectedly: ${err.message}`));

  return job;
}

async function processJob(jobId) {
  const job = await aiJobRepository.findById(jobId);
  if (!job) return;

  await aiJobRepository.markProcessing(jobId);

  try {
    let userContent;
    let note = null;
    if (job.note_id) {
      note = await noteRepository.findById(job.note_id, job.user_id);
      if (!note) throw new AppError('Note not found for AI job', 404, 'NOTE_NOT_FOUND');
    }

    if (job.type === 'ask') {
      userContent = `Note context:\n${note ? note.content : '(no specific note provided)'}\n\nQuestion: ${job.prompt}`;
    } else {
      userContent = `Title: ${note.title}\n\nContent:\n${note.content}`;
    }

    const completion = await client.chat.completions.create({
      model: env.openai.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPTS[job.type] },
        { role: 'user', content: userContent },
      ],
      temperature: job.type === 'extract_tasks' ? 0.2 : 0.5,
    });

    const rawText = completion.choices[0].message.content;
    const usage = completion.usage || {};

    let result;
    if (job.type === 'extract_tasks') {
      const parsedTasks = safeParseTaskArray(rawText);
      if (parsedTasks.length) {
        await taskRepository.createManyFromAi(job.user_id, job.note_id, parsedTasks);
      }
      result = { tasks: parsedTasks };
    } else {
      result = { text: rawText };
    }

    await aiJobRepository.markDone(jobId, {
      result,
      inputTokens: usage.prompt_tokens,
      outputTokens: usage.completion_tokens,
    });
    socketBus.emitToUser(job.user_id, 'ai_job_update', { jobId, status: 'done', result });
  } catch (err) {
    logger.error(`AI job ${jobId} error: ${err.message}`);
    await aiJobRepository.markFailed(jobId, err.message);
    socketBus.emitToUser(job.user_id, 'ai_job_update', { jobId, status: 'failed', error: err.message });
  }
}

function safeParseTaskArray(rawText) {
  try {
    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t) => t && typeof t.title === 'string' && t.title.trim())
      .map((t) => ({
        title: t.title.trim().slice(0, 255),
        description: typeof t.description === 'string' ? t.description.slice(0, 2000) : null,
        priority: ['low', 'medium', 'high'].includes(t.priority) ? t.priority : 'medium',
      }));
  } catch (err) {
    logger.warn(`Failed to parse extract_tasks AI output as JSON: ${err.message}`);
    return [];
  }
}

async function getJob(jobId, userId) {
  const job = await aiJobRepository.findById(jobId, userId);
  if (!job) throw new AppError('AI job not found', 404, 'AI_JOB_NOT_FOUND');
  return job;
}

module.exports = { enqueueJob, processJob, getJob };
