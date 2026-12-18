const request = require('supertest');
const app = require('../src/app');
const env = require('../src/config/env');
const User = require('../src/models/User');
const authService = require('../src/services/authService');

describe('Google OAuth Authentication API', () => {
  const originalGoogleClientId = env.googleClientId;

  beforeEach(() => {
    env.googleClientId = 'test-google-client-id.apps.googleusercontent.com';
  });

  afterEach(() => {
    env.googleClientId = originalGoogleClientId;
    jest.restoreAllMocks();
  });

  it('POST /api/auth/google returns 400 when credential is missing or too short', async () => {
    const res = await request(app).post('/api/auth/google').send({ credential: 'short' });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/auth/google returns 401 when Google token verification fails', async () => {
    jest
      .spyOn(authService.googleOAuthClient, 'verifyIdToken')
      .mockRejectedValueOnce(new Error('Wrong number of segments in token'));

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'invalid-google-id-token-payload-123456' });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid or expired google/i);
  });

  it('POST /api/auth/google rejects unverified Google email accounts with 401', async () => {
    jest.spyOn(authService.googleOAuthClient, 'verifyIdToken').mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-unverified',
        email: 'unverified@gmail.com',
        email_verified: false,
        name: 'Unverified User',
      }),
    });

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-format-google-id-token-1234567890' });

    expect(res.statusCode).toBe(401);
    expect(res.body.message).toMatch(/verify your email address with google/i);
  });

  it('POST /api/auth/google blocks admin accounts from bypassing admin portal login', async () => {
    jest.spyOn(authService.googleOAuthClient, 'verifyIdToken').mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-admin',
        email: 'admin@pizzora.local',
        email_verified: true,
        name: 'Admin User',
      }),
    });

    jest.spyOn(User, 'findOne').mockResolvedValueOnce({
      _id: '507f1f77bcf86cd799439011',
      email: 'admin@pizzora.local',
      role: 'admin',
      isActive: true,
    });

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-format-google-id-token-admin-12345' });

    expect(res.statusCode).toBe(403);
    expect(res.body.message).toMatch(/admin portal/i);
  });

  it('POST /api/auth/google creates a verified customer user and issues JWT + cookie', async () => {
    jest.spyOn(authService.googleOAuthClient, 'verifyIdToken').mockResolvedValueOnce({
      getPayload: () => ({
        sub: 'google-sub-123456789',
        email: 'pizza.lover@gmail.com',
        email_verified: true,
        name: 'Pizza Lover',
        picture: 'https://example.com/avatar.jpg',
      }),
    });

    jest.spyOn(User, 'findOne').mockResolvedValueOnce(null);

    const createdUserDoc = {
      _id: '507f1f77bcf86cd799439022',
      name: 'Pizza Lover',
      email: 'pizza.lover@gmail.com',
      authProvider: 'google',
      googleId: 'google-sub-123456789',
      avatar: 'https://example.com/avatar.jpg',
      role: 'customer',
      isVerified: true,
      toJSON() {
        return {
          _id: this._id,
          name: this.name,
          email: this.email,
          authProvider: this.authProvider,
          avatar: this.avatar,
          role: this.role,
          isVerified: this.isVerified,
        };
      },
    };

    const createSpy = jest.spyOn(User, 'create').mockResolvedValueOnce(createdUserDoc);

    const res = await request(app)
      .post('/api/auth/google')
      .send({ credential: 'valid-format-google-id-token-customer-12345' });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('pizza.lover@gmail.com');
    expect(res.body.data.user.authProvider).toBe('google');
    expect(res.body.data.user.isVerified).toBe(true);
    expect(Array.isArray(res.headers['set-cookie'])).toBe(true);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'pizza.lover@gmail.com',
        authProvider: 'google',
        googleId: 'google-sub-123456789',
        role: 'customer',
        isVerified: true,
      })
    );
  });
});
