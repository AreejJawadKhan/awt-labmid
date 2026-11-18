const http = require('http');
const express = require('express');
const cors = require('cors');
const { port, clientOrigin, jwtSecret } = require('./config');
const { initSocket } = require('./socket');
const { pool } = require('./db');
const { redis } = require('./cache');
const { notFound, errorHandler } = require('./middleware/errors');

if (!process.env.JWT_SECRET || jwtSecret === 'dev-secret-change-me') {
  console.warn('[config] JWT_SECRET is not set - using an insecure development secret');
}

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: clientOrigin.split(','), exposedHeaders: ['X-Cache', 'Location'] }));
app.use(express.json({ limit: '100kb' }));

app.get('/health', async (_req, res) => {
  let db = 'down';
  try { await pool.query('SELECT 1'); db = 'up'; } catch (_) { /* reported below */ }
  res.status(db === 'up' ? 200 : 503).json({ status: db === 'up' ? 'ok' : 'degraded', db, redis: redis.status === 'ready' ? 'up' : 'down' });
});

app.use('/auth', require('./routes/auth'));
app.use('/equipment', require('./routes/equipment'));
app.use('/loans', require('./routes/loans'));
app.use('/users', require('./routes/users'));

app.use(notFound);
app.use(errorHandler);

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
