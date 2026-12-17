const mongoose = require('mongoose');
const env = require('./env');

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(`[MongoDB] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (err) => {
    console.error(`[MongoDB] Connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected');
  });
};

/**
 * Connect to MongoDB using the configured MONGO_URI.
 * Returns true if connected, false if initial connection failed.
 */
const connectDB = async () => {
  registerConnectionListeners();

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (error) {
    console.error(`[MongoDB] Initial connection failed: ${error.message}`);
    return false;
  }
};

/**
 * Disconnect cleanly from MongoDB during graceful shutdown.
 */
const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

/**
 * Return current Mongoose connection state without exposing credentials.
 */
const getDbStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    state: READY_STATES[readyState] || 'unknown',
    name: mongoose.connection.name || null,
  };
};

module.exports = {
  connectDB,
  disconnectDB,
  getDbStatus,
};
