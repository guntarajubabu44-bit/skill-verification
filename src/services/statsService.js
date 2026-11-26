import { Screening } from '../models/Screening.js';
import { ClinicalReview } from '../models/ClinicalReview.js';
import { Referral } from '../models/Referral.js';
import { Appointment } from '../models/Appointment.js';
import { Investigation } from '../models/Investigation.js';

export const getPublicStats = async () => {
  const [
    totalScreenings,
    doctorReviews,
    referrals,
    completedAppointments,
    pendingInvestigations,
  ] = await Promise.all([
    Screening.countDocuments({ isDeleted: false }),
    ClinicalReview.countDocuments({ isDeleted: false, status: 'signed' }),
    Referral.countDocuments({ isDeleted: false }),
    Appointment.countDocuments({
      isDeleted: false,
      status: { $in: ['attended', 'completed'] },
    }),
    Investigation.countDocuments({
      isDeleted: false,
      status: { $in: ['advised', 'scheduled', 'performed', 'sample_collected', 'report_pending'] },
    }),
  ]);

  return {
    totalScreenings,
    doctorReviews,
    referrals,
    completedAppointments,
    pendingInvestigations,
    generatedAt: new Date().toISOString(),
  };
};
