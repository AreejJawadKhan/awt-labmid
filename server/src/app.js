const express = require('express');
const cors = require('cors');
const { clientOrigin, jwtSecret } = require('./config');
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
// Versioned API consumed by the Next.js frontend (web/)
app.use('/api/v1', require('./routes/v1'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
