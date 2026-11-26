/**
 * AAROGYA DRISHTI - Clear Demo / Synthetic Data Script
 * Cleans synthetic patients, screenings, investigations, referrals, appointments,
 * and outcomes while preserving administrator and authorized staff access credentials,
 * or optionally performing a full database reset.
 */

import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { logger } from '../src/utils/logger.js';

export const clearDemoData = async (keepStaffAccounts = true) => {
  logger.info('=== Starting Demo / Synthetic Data Removal ===');

  const clinicalCollections = [
    'patients',
    'screenings',
    'image_metas',
    'ai_results',
    'clinical_reviews',
    'consents',
    'referrals',
    'appointments',
    'slots',
    'consultation_outcomes',
    'investigations',
    'clinical_conclusions',
    'treatment_linkages',
    'follow_up_tasks',
    'transport_supports',
  ];

  // 1. Wipe all synthetic clinical / patient records
  for (const col of clinicalCollections) {
    try {
      const res = await mongoose.connection.collection(col).deleteMany({});
      logger.info(`Cleared collection [${col}]: ${res.deletedCount} documents deleted.`);
    } catch (err) {
      logger.warn(`Could not clear collection [${col}]: ${err.message}`);
    }
  }

  // 2. Staff accounts & facilities handling
  if (!keepStaffAccounts) {
    try {
      const uRes = await mongoose.connection.collection('users').deleteMany({});
      logger.info(`Cleared [users]: ${uRes.deletedCount} accounts deleted.`);
      const fRes = await mongoose.connection.collection('facilities').deleteMany({});
      logger.info(`Cleared [facilities]: ${fRes.deletedCount} records deleted.`);
    } catch (err) {
      logger.warn(`Could not clear users/facilities: ${err.message}`);
    }
  } else {
    // Only delete synthetic patient users
    try {
      const res = await mongoose.connection.collection('users').deleteMany({ role: 'patient' });
      logger.info(`Cleared synthetic patient users: ${res.deletedCount} deleted.`);
    } catch (err) {
      logger.warn(`Could not clear patient users: ${err.message}`);
    }
  }

  logger.info('=== Demo Data Successfully Removed. Database is clean and ready for new data! ===');
};

// Direct script execution
if (process.argv[1] && process.argv[1].endsWith('clearDemoData.js')) {
  const fullReset = process.argv.includes('--full');
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      await clearDemoData(!fullReset);
      await mongoose.disconnect();
      console.log('Cleanup complete.');
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Error during demo data cleanup:', err);
      process.exit(1);
    });
}
