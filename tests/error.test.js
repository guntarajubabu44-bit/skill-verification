import request from 'supertest';
import express from 'express';
import { AppError } from '../utils/appError.js';
import { errorHandler } from '../middleware/error.middleware.js';
import { notFound } from '../middleware/notFound.middleware.js';
import app from '../app.js';

describe('Error Handling Middleware', () => {
  it('should return 404 for unknown route in standard error shape', async () => {
    const res = await request(app).get('/api/v1/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('not found'),
      })
    );
  });

  it('should return standard error shape when an AppError is thrown', async () => {
    const testApp = express();
    testApp.use(express.json());

    testApp.get('/test-operational-error', () => {
      throw new AppError('Resource already exists', 409, { field: 'email' });
    });

    testApp.use(notFound);
    testApp.use(errorHandler);

    const res = await request(testApp).get('/test-operational-error');

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: 'Resource already exists',
      error: { field: 'email' },
    });
  });

  it('should handle Mongoose CastError with 400 status', async () => {
    const testApp = express();
    testApp.get('/test-cast-error', () => {
      const err = new Error('Cast to ObjectId failed');
      err.name = 'CastError';
      err.path = '_id';
      err.value = 'invalid-id-format';
      throw err;
    });
    testApp.use(errorHandler);

    const res = await request(testApp).get('/test-cast-error');

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Invalid value 'invalid-id-format' for field '_id'");
  });

  it('should handle JWT token error with 401 status', async () => {
    const testApp = express();
    testApp.get('/test-jwt-error', () => {
      const err = new Error('jwt malformed');
      err.name = 'JsonWebTokenError';
      throw err;
    });
    testApp.use(errorHandler);

    const res = await request(testApp).get('/test-jwt-error');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Invalid token');
  });

  it('should handle JWT expired error with 401 status', async () => {
    const testApp = express();
    testApp.get('/test-jwt-expired', () => {
      const err = new Error('jwt expired');
      err.name = 'TokenExpiredError';
      throw err;
    });
    testApp.use(errorHandler);

    const res = await request(testApp).get('/test-jwt-expired');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Token has expired');
  });
});
