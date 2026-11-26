import { Router } from 'express';
import mongoose from 'mongoose';
import { apiResponse } from '../utils/apiResponse.js';

const router = Router();

const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * @route   GET /api/v1/health
 * @desc    Health check endpoint returning uptime, database status, and current timestamp
 * @access  Public
 */
router.get('/health', (req, res) => {
  const readyState = mongoose.connection.readyState;
  const dbState = DB_STATES[readyState] || 'unknown';

  const healthData = {
    uptime: Math.floor(process.uptime()),
    uptimeFormatted: `${(process.uptime() / 60).toFixed(2)} mins`,
    db: dbState,
    timestamp: new Date().toISOString(),
  };

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Service is healthy',
    data: healthData,
  });
});

export default router;
