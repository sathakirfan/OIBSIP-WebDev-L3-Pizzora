const cron = require('node-cron');
const env = require('../config/env');
const { checkAndSendLowStockAlerts } = require('../services/stockAlertService');

let scheduledTask = null;

const runStockMonitorCycle = async () => {
  try {
    const result = await checkAndSendLowStockAlerts({ force: false });
    if (result.alertedCount > 0) {
      console.log(
        `[StockMonitor] Sent low-stock alert for ${result.alertedCount} ingredient(s).`
      );
    }
    return result;
  } catch (err) {
    console.error('[StockMonitor] Scheduled check failed:', err.message);
    return null;
  }
};

const startStockMonitorJob = () => {
  if (env.nodeEnv === 'test' || scheduledTask) {
    return scheduledTask;
  }

  // Runs every 15 minutes to monitor ingredient thresholds
  scheduledTask = cron.schedule('*/15 * * * *', () => {
    runStockMonitorCycle();
  });

  console.log('[StockMonitor] Scheduled cron job active (every 15 minutes).');
  return scheduledTask;
};

const stopStockMonitorJob = () => {
  if (scheduledTask) {
    scheduledTask.stop();
    scheduledTask = null;
  }
};

module.exports = {
  startStockMonitorJob,
  stopStockMonitorJob,
  runStockMonitorCycle,
};
