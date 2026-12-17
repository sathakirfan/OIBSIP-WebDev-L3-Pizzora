const AppError = require('../utils/appError');

const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const formatted = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    return next(
      new AppError(formatted[0]?.message || 'Validation failed', 400, formatted)
    );
  }

  req.body = result.data;
  return next();
};

module.exports = { validateBody };
