import request from 'supertest';
import app from '../app.js';

describe('GET /api/v1/health', () => {
  it('should return 200 and report database as connected', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(res.body).toHaveProperty('message', 'Service is healthy');
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('uptime');
    expect(res.body.data.db).toBe('connected');
    expect(res.body.data).toHaveProperty('timestamp');
  });
});
