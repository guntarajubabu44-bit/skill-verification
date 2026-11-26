import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { logger } from '../src/utils/logger.js';

export const initMasterAdmin = async () => {
  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    logger.info(`Master admin already exists: ${existingAdmin.email}`);
    return existingAdmin;
  }

  const passwordHash = await bcrypt.hash('Pass@12345', 10);
  const admin = await User.create({
    username: 'admin.director',
    email: 'admin@aarogya.in',
    fullName: 'Platform State Administrator',
    passwordHash,
    role: 'admin',
    status: 'active',
    preferredLanguage: 'en',
  });

  logger.info(`Master Admin initialized: ${admin.email}`);
  return admin;
};

if (process.argv[1] && process.argv[1].endsWith('initMasterAdmin.js')) {
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      await initMasterAdmin();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Error initializing master admin:', err);
      process.exit(1);
    });
}
