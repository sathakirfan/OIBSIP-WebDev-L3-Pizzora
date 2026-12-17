const http = require('http');

const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { startStockMonitorJob, stopStockMonitorJob } = require('./jobs/stockMonitorJob');
const { initSocketServer } = require('./sockets/socketServer');

const server = http.createServer(app);
const io = initSocketServer(server);
app.set('io', io);

const startServer = async () => {
  const dbConnected = await connectDB();
  if (!dbConnected) {
    console.warn(
      '[Server] Starting HTTP server without active MongoDB connection. Configure MONGO_URI in backend/.env.'
    );
  }

  server.listen(env.port, () => {
    console.log(`[Server] PIZZORA backend listening on http://localhost:${env.port} (${env.nodeEnv})`);
    if (dbConnected) {
      startStockMonitorJob();
    }
  });
};

const shutdown = async (signal) => {
  console.log(`\n[Server] ${signal} received. Shutting down gracefully...`);
  stopStockMonitorJob();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  startServer();
}

module.exports = { server, io, startServer };
