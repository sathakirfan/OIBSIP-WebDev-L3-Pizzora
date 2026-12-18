const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });

const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/pizzora',
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  allowedOrigins: clientUrls,
  jwtSecret: process.env.JWT_SECRET || 'pizzora_dev_fallback_secret',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  jwtCookieExpire: Number(process.env.JWT_COOKIE_EXPIRE) || 7,
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  emailFrom: process.env.EMAIL_FROM || 'PIZZORA <no-reply@pizzora.local>',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
};

module.exports = env;
