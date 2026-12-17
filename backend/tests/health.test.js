const request = require('supertest');
const app = require('../src/app');
const { sanitizeValue } = require('../src/middleware/sanitizeMiddleware');

describe('Phase 1 & Security Middleware Checks', () => {
  it('GET /api/health returns service status and database state', async () => {
    const res = await request(app).get('/api/health');

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('service', 'pizzora-backend');
    expect(res.body.data).toHaveProperty('timestamp');
    expect(res.body.data).toHaveProperty('database');
    expect(res.body.data.database).toHaveProperty('connected');
    expect(res.body.data.database).toHaveProperty('state');
  });

  it('GET /api/unknown-route returns standardized 404 error', async () => {
    const res = await request(app).get('/api/unknown-route');

    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Route not found');
  });

  it('strips MongoDB $ operators and dot-notation keys from request payloads', () => {
    const sanitized = sanitizeValue({
      email: 'user@example.com',
      $gt: '',
      nested: { 'role.admin': true, safe: 'ok' },
    });

    expect(sanitized).toEqual({
      email: 'user@example.com',
      nested: { safe: 'ok' },
    });
  });
});
