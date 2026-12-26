const http = require('http');
const app = require('./app');
const { port } = require('./config');
const { initSocket } = require('./socket');
const { pool } = require('./db');
const { redis } = require('./cache');

const server = http.createServer(app);
const io = initSocket(server);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') console.error(`[server] port ${port} is already in use - is another API instance running?`);
  else console.error('[server]', err);
  process.exit(1);
});

server.listen(port, async () => {
  console.log(`API + Socket.IO listening on http://localhost:${port}`);
  try {
    await pool.query('SELECT 1');
    console.log('[pg] connected');
  } catch (e) {
    console.error(`[pg] cannot reach the database (${e.message}). Requests will fail with 500 until it is up.`);
  }
});

// Log instead of dying silently; a bug here should be visible, not swallowed
process.on('unhandledRejection', (reason) => console.error('[unhandledRejection]', reason));

// Graceful shutdown: stop taking connections, finish in-flight requests, close pools
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[server] ${signal} received, shutting down`);
  const force = setTimeout(() => process.exit(1), 10000);
  force.unref();
  io.close();
  server.close(async () => {
    await Promise.allSettled([pool.end(), redis.quit()]);
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = { app, server };
