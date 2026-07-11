jest.mock('../../config/db', () => ({
  pool: { query: jest.fn(), getConnection: jest.fn() },
  testConnection: jest.fn().mockResolvedValue(true),
}));

const request = require('supertest');
const app = require('../../app');

describe('GET /api/v1/health', () => {
  it('returns ok status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
  });
});

describe('POST /api/v1/auth/register - validation', () => {
  it('rejects a short password', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Jane Doe', email: 'jane@example.com', password: 'short' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects an invalid email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Jane Doe', email: 'not-an-email', password: 'password123' });

    expect(res.status).toBe(422);
  });
});

describe('GET /api/v1/notes - auth required', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/v1/notes');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_TOKEN');
  });
});
