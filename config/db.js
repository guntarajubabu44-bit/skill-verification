import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let isConnected = false;

/**
 * Connect to MongoDB with retry logic
 * @param {Object} [options]
 * @param {number} [options.maxRetries=5]
 * @param {number} [options.retryDelayMs=2000]
 * @param {string} [options.uri]
 * @returns {Promise<mongoose.Connection>}
 */
export const connectDB = async ({
  maxRetries = 5,
  retryDelayMs = 2000,
  uri = env.MONGO_URI,
} = {}) => {
  if (isConnected || mongoose.connection.readyState === 1) {
    logger.info('MongoDB is already connected.');
    return mongoose.connection;
  }

  // Setup connection event listeners once
  mongoose.connection.on('connected', () => {
    isConnected = true;
    logger.info(`MongoDB connected successfully to ${mongoose.connection.host}`);
  });

  mongoose.connection.on('error', (err) => {
    logger.error('MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    logger.warn('MongoDB disconnected');
  });

  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      attempt += 1;
      logger.info(`Attempting MongoDB connection (Attempt ${attempt}/${maxRetries})...`);

      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
      });

      isConnected = true;
      return mongoose.connection;
    } catch (error) {
      logger.error(`MongoDB connection attempt ${attempt} failed:`, error.message);

      if (attempt >= maxRetries) {
        logger.error(`All ${maxRetries} MongoDB connection attempts failed.`);
        throw error;
      }

      const backoffDelay = retryDelayMs * Math.pow(1.5, attempt - 1);
      logger.info(`Retrying MongoDB connection in ${(backoffDelay / 1000).toFixed(1)}s...`);
      await new Promise((resolve) => setTimeout(resolve, backoffDelay));
    }
  }

  return mongoose.connection;
};

/**
 * Disconnect from MongoDB gracefully
 * @returns {Promise<void>}
 */
export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    try {
      await mongoose.disconnect();
      isConnected = false;
      logger.info('MongoDB disconnected cleanly via disconnectDB().');
    } catch (error) {
      logger.error('Error during MongoDB disconnection:', error.message);
      throw error;
    }
  }
};

export default { connectDB, disconnectDB };
