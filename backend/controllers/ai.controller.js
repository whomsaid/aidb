const asyncHandler = require('../utils/asyncHandler');
const { success } = require('../utils/apiResponse');
const aiService = require('../services/ai.service');

const summarize = asyncHandler(async (req, res) => {
  const job = await aiService.enqueueJob({
    userId: req.user.id,
    noteId: req.params.id,
    type: 'summarize',
  });
  return success(res, { statusCode: 202, data: { jobId: job.id, status: job.status } });
});

const extractTasks = asyncHandler(async (req, res) => {
  const job = await aiService.enqueueJob({
    userId: req.user.id,
    noteId: req.params.id,
    type: 'extract_tasks',
  });
  return success(res, { statusCode: 202, data: { jobId: job.id, status: job.status } });
});

const ask = asyncHandler(async (req, res) => {
  const job = await aiService.enqueueJob({
    userId: req.user.id,
    noteId: req.body.noteId || null,
    type: 'ask',
    prompt: req.body.question,
  });
  return success(res, { statusCode: 202, data: { jobId: job.id, status: job.status } });
});

const getJob = asyncHandler(async (req, res) => {
  const job = await aiService.getJob(req.params.id, req.user.id);
  return success(res, { data: job });
});

module.exports = { summarize, extractTasks, ask, getJob };
