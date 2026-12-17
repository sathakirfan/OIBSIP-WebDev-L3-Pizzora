const Razorpay = require('razorpay');
const env = require('./env');

const PLACEHOLDER_KEYS = new Set([
  '',
  'rzp_test_placeholder',
  'rzp_test_your_key_id',
  'rzp_test_secret_placeholder',
  'your_razorpay_test_secret',
]);

const isRazorpayConfigured = () =>
  Boolean(
    env.razorpayKeyId &&
      env.razorpayKeySecret &&
      !PLACEHOLDER_KEYS.has(env.razorpayKeyId) &&
      !PLACEHOLDER_KEYS.has(env.razorpayKeySecret)
  );

const isTestModeKey = () =>
  String(env.razorpayKeyId || '').startsWith('rzp_test_');

let razorpayInstance = null;

const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) {
    return null;
  }
  if (!isTestModeKey()) {
    throw new Error('PIZZORA only permits Razorpay TEST MODE keys (rzp_test_*).');
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.razorpayKeyId,
      key_secret: env.razorpayKeySecret,
    });
  }
  return razorpayInstance;
};

module.exports = {
  getRazorpayClient,
  isRazorpayConfigured,
  isTestModeKey,
};
