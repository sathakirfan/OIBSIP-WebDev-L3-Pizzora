const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { connectDB, disconnectDB } = require('../src/config/db');
const { seedCatalogue } = require('../src/utils/seedData');
const User = require('../src/models/User');

const runSeed = async () => {
  const connected = await connectDB();
  if (!connected) {
    console.error('[Seed] Cannot connect to MongoDB. Check MONGO_URI in backend/.env.');
    process.exit(1);
  }

  try {
    const result = await seedCatalogue();
    console.log(
      `[Seed] Catalogue ready: ${result.ingredientsCount} ingredients verified, ${result.createdProducts} new products inserted.`
    );

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;
    const adminName = process.env.ADMIN_NAME || 'PIZZORA Admin';

    if (adminEmail && adminPassword) {
      const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
      if (!existingAdmin) {
        await User.create({
          name: adminName,
          email: adminEmail.toLowerCase(),
          phone: '9999999999',
          password: adminPassword,
          role: 'admin',
          isVerified: true,
        });
        console.log(`[Seed] Admin user created for ${adminEmail}`);
      } else {
        console.log(`[Seed] Admin user already exists (${adminEmail})`);
      }
    } else {
      console.log('[Seed] Skipping admin creation (set ADMIN_EMAIL and ADMIN_PASSWORD in env to seed admin).');
    }
  } finally {
    await disconnectDB();
  }
};

runSeed().catch((err) => {
  console.error('[Seed] Error:', err);
  process.exit(1);
});
