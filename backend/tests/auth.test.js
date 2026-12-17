const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const PasswordResetToken = require('../src/models/PasswordResetToken');
const { generateRandomToken, hashToken } = require('../src/utils/token');

describe('Phase 4 Authentication & Profile API', () => {
  const testEmail = `pizzora.test.${Date.now()}@example.com`;
  let dbReady = false;
  let authCookie = '';

  beforeAll(async () => {
    dbReady = await connectDB();
  }, 15000);

  afterAll(async () => {
    if (dbReady) {
      const user = await User.findOne({ email: testEmail });
      if (user) {
        await PasswordResetToken.deleteMany({ user: user._id });
        await User.deleteOne({ _id: user._id });
      }
      await disconnectDB();
    }
  });

  it('GET /api/auth/me rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/auth/register validates input fields via Zod', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      phone: '12345',
      password: 'weak',
      confirmPassword: 'different',
    });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it('registers, prevents duplicates, logs in, verifies email, updates profile, and resets password', async () => {
    if (!dbReady) {
      throw new Error('MongoDB connection required for integration test');
    }

    // 1. Register
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email: testEmail,
      phone: '9876543210',
      password: 'PizzaPass123',
      confirmPassword: 'PizzaPass123',
    });

    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.user.email).toBe(testEmail);
    expect(regRes.body.data.user.password).toBeUndefined();
    expect(regRes.body.data.user.verificationTokenHash).toBeUndefined();
    expect(regRes.body.data.user.isVerified).toBe(false);

    const setCookieHeader = regRes.headers['set-cookie'];
    expect(Array.isArray(setCookieHeader)).toBe(true);
    authCookie = setCookieHeader[0].split(';')[0];

    // 2. Duplicate email check
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email: testEmail,
      phone: '9876543210',
      password: 'PizzaPass123',
      confirmPassword: 'PizzaPass123',
    });
    expect(dupRes.statusCode).toBe(409);

    // 3. Invalid login
    const badLogin = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword1',
    });
    expect(badLogin.statusCode).toBe(401);

    // 4. Valid login
    const goodLogin = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'PizzaPass123',
    });
    expect(goodLogin.statusCode).toBe(200);
    expect(goodLogin.body.data.user.email).toBe(testEmail);

    // 5. Authenticated /me
    const meRes = await request(app).get('/api/auth/me').set('Cookie', [authCookie]);
    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.data.user.email).toBe(testEmail);

    // 6. Email verification using valid raw token
    const rawVerifyToken = generateRandomToken();
    await User.updateOne(
      { email: testEmail },
      {
        verificationTokenHash: hashToken(rawVerifyToken),
        verificationTokenExpires: new Date(Date.now() + 60000),
      }
    );

    const verifyRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: rawVerifyToken });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.data.user.isVerified).toBe(true);

    // Reusing verification token fails
    const reuseVerify = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: rawVerifyToken });
    expect(reuseVerify.statusCode).toBe(400);

    // 7. Profile & address update
    const profileRes = await request(app)
      .put('/api/users/profile')
      .set('Cookie', [authCookie])
      .send({
        name: 'Test Customer Updated',
        addresses: [
          {
            label: 'Home',
            street: '42 Oven Street',
            city: 'Bengaluru',
            state: 'Karnataka',
            postalCode: '560038',
            isDefault: true,
          },
        ],
      });
    expect(profileRes.statusCode).toBe(200);
    expect(profileRes.body.data.user.name).toBe('Test Customer Updated');
    expect(profileRes.body.data.user.addresses).toHaveLength(1);

    // 8. Password reset flow
    const userDoc = await User.findOne({ email: testEmail });
    const rawResetToken = generateRandomToken();
    await PasswordResetToken.create({
      user: userDoc._id,
      tokenHash: hashToken(rawResetToken),
      expiresAt: new Date(Date.now() + 60000),
    });

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: rawResetToken,
      password: 'NewPizzaPass456',
      confirmPassword: 'NewPizzaPass456',
    });
    expect(resetRes.statusCode).toBe(200);

    // Reusing reset token fails
    const reuseReset = await request(app).post('/api/auth/reset-password').send({
      token: rawResetToken,
      password: 'AnotherPass789',
      confirmPassword: 'AnotherPass789',
    });
    expect(reuseReset.statusCode).toBe(400);

    // Login with new password succeeds
    const newLogin = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'NewPizzaPass456',
    });
    expect(newLogin.statusCode).toBe(200);
  }, 25000);
});
