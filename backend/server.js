const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const env = require('./config/env');
const { testConnection } = require('./config/db');
const { verifyAccessToken } = require('./utils/jwt.util');
const socketBus = require('./utils/socketBus');
const logger = require('./utils/logger');

const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: env.clientOrigins.length ? env.clientOrigins : '*', credentials: true },
});

// Authenticate socket connections with the same JWT access token used for REST calls.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    const payload = verifyAccessToken(token);
    socket.userId = payload.sub;
    return next();
  } catch (err) {
    return next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  // Each user joins a private room; ai.service (or a job worker) can emit
  // `io.to(`user:${userId}`).emit('ai_job_update', job)` when a job completes.
  socket.join(`user:${socket.userId}`);
  logger.info(`Socket connected for user ${socket.userId}`);

  socket.on('disconnect', () => {
    logger.info(`Socket disconnected for user ${socket.userId}`);
  });
});

// Expose io so services (e.g. ai.service after processJob) can emit events.
app.set('io', io);
socketBus.setIo(io);

async function start() {
  try {
    await testConnection();
    server.listen(env.port, () => {
      logger.info(`NoteMind AI backend listening on port ${env.port} [${env.nodeEnv}]`);
    });
  } catch (err) {
    logger.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  }
}

process.on('unhandledRejection', (reason) => {
  logger.error(`Unhandled rejection: ${reason}`);
});

start();

module.exports = server;
