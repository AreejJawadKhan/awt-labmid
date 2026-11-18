const { HttpError } = require('../errors');

// Usage: authorize('staff', 'admin')
function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'UNAUTHENTICATED', 'Not authenticated'));
    if (!roles.includes(req.user.role)) {
      return next(new HttpError(403, 'FORBIDDEN', `Requires role: ${roles.join(' or ')}`));
    }
    next();
  };
}

module.exports = authorize;
