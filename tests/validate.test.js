import request from 'supertest';
import express from 'express';
import { z } from 'zod';
import { validate } from '../middleware/validate.middleware.js';
import { errorHandler } from '../middleware/error.middleware.js';

describe('Validation Middleware', () => {
  const setupApp = (schema) => {
    const app = express();
    app.use(express.json());

    app.post('/api/test-validation', validate(schema), (req, res) => {
      res.status(200).json({ success: true, body: req.body, query: req.query });
    });

    app.use(errorHandler);
    return app;
  };

  it('should pass and return 200 for valid body payload', async () => {
    const schema = {
      body: z.object({
        email: z.string().email(),
        age: z.number().int().min(18),
      }),
    };
    const app = setupApp(schema);

    const res = await request(app)
      .post('/api/test-validation')
      .send({ email: 'john@example.com', age: 25 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.body).toEqual({ email: 'john@example.com', age: 25 });
  });

  it('should return 400 when body payload fails validation', async () => {
    const schema = {
      body: z.object({
        email: z.string().email('Invalid email address'),
        age: z.number().int().min(18, 'Age must be at least 18'),
      }),
    };
    const app = setupApp(schema);

    const res = await request(app)
      .post('/api/test-validation')
      .send({ email: 'invalid-email', age: 15 });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Validation failed');
    expect(Array.isArray(res.body.error)).toBe(true);
    expect(res.body.error.length).toBe(2);
  });
});
