const { HttpError } = require('../errors');

// validate({ body: schema, params: schema, query: schema }) using zod
function validate(schemas) {
  return (req, _res, next) => {
    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (!result.success) {
        return next(
          new HttpError(400, 'VALIDATION_ERROR', 'Request validation failed',
            result.error.issues.map((i) => ({ path: [part, ...i.path].join('.'), message: i.message })))
        );
      }
      // Express 4 allows reassigning these; store parsed values separately to be safe
      req.valid = req.valid || {};
      req.valid[part] = result.data;
    }
    next();
  };
}

module.exports = validate;
