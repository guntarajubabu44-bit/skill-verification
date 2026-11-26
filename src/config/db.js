import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';
import { MongoMemoryServer } from 'mongodb-memory-server';

let isConnected = false;
let memoryServer = null;

export const connectDB = async (uri = env.MONGODB_URI) => {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // 1. Try connecting to specified URI (e.g. local or external MongoDB)
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000,
    });
    isConnected = true;
    logger.info(`MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);

    if (env.DEMO_DATA_ENABLED) {
      try {
      const { User } = await import('../models/User.js');
      const count = await User.countDocuments();
      if (count === 0) {
        logger.info('Database is empty. Automatically seeding ITDA Paderu synthetic data...');
        const { seedPaderuData } = await import('../../scripts/seedPaderu.js');
        await seedPaderuData();
      }
      } catch (seedErr) {
        logger.warn('Auto-seed check skipped:', { error: seedErr.message });
      }
    }

    return conn.connection;
  } catch (error) {
    if (env.NODE_ENV === 'test') {
      logger.error('MongoDB connection error in test:', { error: error.message });
      throw error;
    }

    if (env.NODE_ENV !== 'development' || !env.DEMO_DATA_ENABLED) {
      throw new Error(
        'Could not connect to MongoDB. Configure MONGODB_URI for live data. The in-memory demo database is disabled.',
        { cause: error }
      );
    }

    logger.warn('Could not connect to external MongoDB. Launching in-memory demo database...');
    try {
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri();
      const conn = await mongoose.connect(memUri);
      isConnected = true;
      logger.info(`In-Memory MongoDB Connected at: ${memUri}`);

      // Seed synthetic data
      logger.info('Seeding ITDA Paderu synthetic evaluator data into memory database...');
      const { seedPaderuData } = await import('../../scripts/seedPaderu.js');
      await seedPaderuData();
      logger.info('In-Memory MongoDB successfully seeded and ready!');

      return conn.connection;
    } catch (memError) {
      logger.error('Failed to initialize in-memory MongoDB:', { error: memError.message });
      process.exit(1);
    }
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    isConnected = false;
    logger.info('MongoDB Disconnected');
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
    logger.info('In-Memory MongoDB Server Stopped');
  }
};
