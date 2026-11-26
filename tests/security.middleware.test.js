import request from 'supertest';
import express from 'express';
import { requestContext } from '../middleware/requestContext.middleware.js';
import { sanitizeTextInputs } from '../middleware/inputSanitize.middleware.js';

describe('request hardening middleware', () => {
  it('returns a validated request ID and writes it to the response header', async () => {
    const app = express(); app.use(requestContext); app.get('/', (req, res) => res.json({ id: req.id }));
    const response = await request(app).get('/').set('x-request-id', 'integration-123');
    expect(response.headers['x-request-id']).toBe('integration-123');
    expect(response.body.id).toBe('integration-123');
  });

  it('replaces HTML metacharacters in free-text fields but preserves URL fields', async () => {
    const app = express(); app.use(express.json()); app.use(sanitizeTextInputs); app.post('/', (req, res) => res.json(req.body));
    const response = await request(app).post('/').send({ name: '<script>alert(1)</script>', repoUrl: 'https://example.test/?a=1&b=2' });
    expect(response.body.name).toContain('&lt;script&gt;');
    expect(response.body.repoUrl).toBe('https://example.test/?a=1&b=2');
  });
});
