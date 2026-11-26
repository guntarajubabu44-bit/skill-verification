import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/user.model.js';
import { hashPassword } from '../services/auth.service.js';
import { logger } from '../utils/logger.js';

const seedAdmin = async () => {
  try {
    logger.info('Starting Admin user seeding...');
    await connectDB();

    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@skillverification.local').toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === 'production' ? '' : 'Admin@123456');
    if (adminPassword.length < 12) throw new Error('Set ADMIN_PASSWORD to at least 12 characters.');
    const adminName = process.env.ADMIN_NAME || 'System Administrator';

    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      logger.info(`Admin user with email '${adminEmail}' already exists. Skipping seed.`);
      await disconnectDB();
      process.exit(0);
    }

    const passwordHash = await hashPassword(adminPassword);

    const admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      emailVerified: true,
      isActive: true,
    });

    logger.info('=============================================');
    logger.info('✅ Admin user created successfully:');
    logger.info(`   ID:       ${admin._id}`);
    logger.info(`   Name:     ${admin.name}`);
    logger.info(`   Email:    ${admin.email}`);
    logger.info(`   Role:     ${admin.role}`);
    logger.info('=============================================');

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    logger.error('Failed to seed admin user:', error);
    if (mongoose.connection.readyState !== 0) {
      await disconnectDB();
    }
    process.exit(1);
  }
};

seedAdmin();
