jest.mock('../../config/db', () => ({
  pool: { query: jest.fn(), getConnection: jest.fn() },
  testConnection: jest.fn().mockResolvedValue(true),
}));

const request = require('supertest');
const app = require('../../app');

describe('Chat routes - auth required', () => {
  it('rejects listing conversations without a token', async () => {
    const res = await request(app).get('/api/v1/chat/conversations');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('NO_TOKEN');
  });

  it('rejects creating a conversation without a token', async () => {
    const res = await request(app).post('/api/v1/chat/conversations').send({ title: 'Trip planning' });
    expect(res.status).toBe(401);
  });

  it('rejects streaming a message without a token', async () => {
    const res = await request(app)
      .post('/api/v1/chat/conversations/1/messages')
      .send({ content: 'Hello there' });
    expect(res.status).toBe(401);
  });
});
