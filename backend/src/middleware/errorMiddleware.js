const env = require('../config/env');
const { sendError } = require('../utils/apiResponse');

const notFoundHandler = (req, res) => {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  const errorPayload = {
    statusCode,
    message,
  };

  if (err.errors) {
    errorPayload.errors = err.errors;
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[API Error]', err);
  }

  return sendError(res, errorPayload);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
