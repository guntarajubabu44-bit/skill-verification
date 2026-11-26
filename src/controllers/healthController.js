import mongoose from 'mongoose';
import { sendSuccess } from '../utils/apiResponse.js';

export const getHealthHandler = (req, res, next) => {
  try {
    const dbStateMap = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    const readyState = mongoose.connection.readyState;
    const isDbConnected = readyState === 1;

    const healthData = {
      status: isDbConnected ? 'healthy' : 'degraded',
      service: 'Aarogya Drishti Backend API',
      version: '1.0.0',
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: dbStateMap[readyState] || 'unknown',
        connected: isDbConnected,
      },
      timestamp: new Date().toISOString(),
    };

    const statusCode = isDbConnected ? 200 : 503;
    return sendSuccess(res, healthData, statusCode);
  } catch (error) {
    next(error);
  }
};
