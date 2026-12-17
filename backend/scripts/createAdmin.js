const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), override: true });

const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

const createAdmin = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';
  const name = process.env.ADMIN_NAME || 'PIZZORA Admin';

  if (!email || !password) {
    console.error(
      '[CreateAdmin] Please set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env or environment variables.'
    );
    process.exit(1);
  }

  const connected = await connectDB();
  if (!connected) {
    console.error('[CreateAdmin] Unable to connect to MongoDB.');
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ email }).select('+password');
    if (existing) {
      existing.role = 'admin';
      existing.isVerified = true;
      existing.password = password;
      await existing.save();
      console.log(`[CreateAdmin] Updated existing admin account: ${email}`);
    } else {
      await User.create({
        name,
        email,
        phone: '9999999999',
        password,
        role: 'admin',
        isVerified: true,
      });
      console.log(`[CreateAdmin] Created new admin account: ${email}`);
    }
  } finally {
    await disconnectDB();
  }
};

createAdmin().catch((err) => {
  console.error('[CreateAdmin] Error:', err);
  process.exit(1);
});
