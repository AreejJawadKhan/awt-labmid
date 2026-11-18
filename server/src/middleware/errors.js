const { HttpError } = require('../errors');

function notFound(req, _res, next) {
  next(new HttpError(404, 'NOT_FOUND', `Route ${req.method} ${req.originalUrl} not found`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Malformed JSON body' } });
  }
  // Other body-parser errors (413 too large, 415 charset, 400 encoding) carry their own 4xx status
  const status = err.status || err.statusCode;
  if (status >= 400 && status < 500) {
    const code = err.type === 'entity.too.large' ? 'PAYLOAD_TOO_LARGE' : 'BAD_REQUEST';
    return res.status(status).json({ error: { code, message: err.expose ? err.message : 'Bad request' } });
  }
  // Invalid input that slipped past validation (bad date, bad number format)
  if (['22007', '22008', '22P02', '22003'].includes(err.code)) {
    return res.status(400).json({ error: { code: 'INVALID_VALUE', message: 'A value in the request is invalid' } });
  }
  // Postgres constraint errors
  if (err.code === '23505') {
    return res.status(409).json({ error: { code: 'DUPLICATE', message: 'Resource already exists' } });
  }
  if (err.code === '23514') {
    return res.status(409).json({ error: { code: 'CONSTRAINT_VIOLATION', message: 'Capacity constraint violated' } });
  }
  if (err.code === '23503') {
    return res.status(404).json({ error: { code: 'REFERENCE_NOT_FOUND', message: 'Referenced resource not found' } });
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal server error' } });
}

module.exports = { notFound, errorHandler };
