// PM2 process config for the bare-metal / non-Docker deployment path.
// Usage: pm2 start deploy/ecosystem.config.js --env production
//
// Note on scaling: exec_mode 'fork' with 1 instance is the safe default because
// Socket.IO keeps connection state in-process. If you scale to 'cluster' mode
// with multiple instances, add the socket.io-redis adapter so job-update events
// reach the right instance regardless of which one a client is connected to.
module.exports = {
  apps: [
    {
      name: 'notemind-api',
      script: 'server.js',
      cwd: __dirname + '/..',
      instances: 1,
      exec_mode: 'fork',
      watch: false,
      max_memory_restart: '400M',
      env_production: {
        NODE_ENV: 'production',
      },
      error_file: 'logs/pm2-error.log',
      out_file: 'logs/pm2-out.log',
      merge_logs: true,
      time: true,
    },
  ],
};
