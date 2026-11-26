import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { Screening } from '../src/models/Screening.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { Referral } from '../src/models/Referral.js';
import { Appointment } from '../src/models/Appointment.js';
import { Investigation } from '../src/models/Investigation.js';
import { logger } from '../src/utils/logger.js';

export const seedSkeletonData = async () => {
  logger.info('Starting synthetic skeleton data seed...');

  // Clean existing demo collections safely
  await Promise.all([
    Screening.deleteMany({ isSynthetic: true }),
    ClinicalReview.deleteMany({}),
    Referral.deleteMany({}),
    Appointment.deleteMany({}),
    Investigation.deleteMany({}),
  ]);

  // Insert 2 Synthetic Screenings
  const screening1 = await Screening.create({
    phcId: 'PHC-MADUGULA-DEMO',
    status: 'submitted',
    priorityHint: 'routine',
    notes: 'Routine visual screening of oral mucosa. (DEMO SYNTHETIC)',
    visitDate: new Date(),
  });

  const screening2 = await Screening.create({
    phcId: 'PHC-MADUGULA-DEMO',
    status: 'reviewed',
    priorityHint: 'urgent',
    notes: 'Left buccal mucosa white patch observed. (DEMO SYNTHETIC)',
    visitDate: new Date(),
  });

  // Insert 1 Signed Doctor Review
  await ClinicalReview.create({
    screeningId: screening2._id,
    status: 'signed',
    decision: 'urgent_referral',
    clinicalFindings: 'Suspicious leukoplakia on left buccal mucosa requiring specialist consultation. (DEMO SYNTHETIC)',
    signedAt: new Date(),
    signatureHash: 'DEMO-SHA256-SIGNATURE-HASH-12345',
  });

  // Insert 1 Referral
  const referral1 = await Referral.create({
    referralCode: 'REF-2026-DEMO-001',
    screeningId: screening2._id,
    specialty: 'oral_oncology',
    priority: 'urgent',
    reasonText: 'Specialist biopsy evaluation advised. (DEMO SYNTHETIC)',
    status: 'accepted',
  });

  // Insert 1 Completed Appointment
  await Appointment.create({
    appointmentCode: 'APT-2026-DEMO-001',
    referralId: referral1._id,
    type: 'teleconsultation',
    status: 'completed',
    scheduledStart: new Date(Date.now() - 3600000),
    scheduledEnd: new Date(),
    attendance: {
      outcome: 'completed',
      at: new Date(),
    },
  });

  // Insert 1 Pending Investigation
  await Investigation.create({
    referralId: referral1._id,
    type: 'biopsy',
    status: 'scheduled',
    report: {
      summaryText: 'Punch biopsy scheduled at District Hospital. (DEMO SYNTHETIC)',
      isSimulated: true,
    },
  });

  logger.info('Synthetic skeleton data seeded successfully.');
};

// Self execution when run directly via CLI
if (process.argv[1] && process.argv[1].endsWith('seedSkeleton.js')) {
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      await seedSkeletonData();
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      logger.error('Seed execution failed:', { error: err.message });
      process.exit(1);
    });
}
