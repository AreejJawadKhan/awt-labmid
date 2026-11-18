const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');
const { HttpError } = require('../errors');

// Verifies "Authorization: Bearer <jwt>" and sets req.user = { id, role, name, email }
function authenticate(req, _res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'UNAUTHENTICATED', 'Missing or malformed Authorization header'));
  }
  try {
    const payload = jwt.verify(token, jwtSecret);
    req.user = { id: Number(payload.sub), role: payload.role, name: payload.name, email: payload.email };
    next();
  } catch (e) {
    next(new HttpError(401, 'INVALID_TOKEN', 'Token is invalid or expired'));
  }
}

module.exports = authenticate;
