const { getDbStatus } = require('../config/db');
const env = require('../config/env');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * GET /api/health
 * Reports API readiness, uptime, and MongoDB connection state.
 */
const getHealthStatus = (req, res) => {
  const database = getDbStatus();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'PIZZORA API is running',
    data: {
      service: 'pizzora-backend',
      environment: env.nodeEnv,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database,
    },
  });
};

module.exports = {
  getHealthStatus,
};
