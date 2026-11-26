import mongoose from 'mongoose';
import { Screening } from '../models/Screening.js';
import { ClinicalReview } from '../models/ClinicalReview.js';
import { Referral } from '../models/Referral.js';
import { Appointment } from '../models/Appointment.js';
import { Investigation } from '../models/Investigation.js';
import { ClinicalConclusion } from '../models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../models/TreatmentLinkage.js';
import { MissedAppointmentReason } from '../models/MissedAppointmentReason.js';
import { Patient } from '../models/Patient.js';

/**
 * Small-Cell Suppression Rule:
 * Counts strictly greater than 0 and less than 5 are suppressed (< 5)
 * to prevent de-identification of individuals in small rural villages.
 */
export const suppressCount = (count) => {
  if (typeof count !== 'number') return count;
  if (count > 0 && count < 5) {
    return '< 5';
  }
  return count;
};

/**
 * Build patient matching filter for geographic scoping
 */
const buildPatientGeoFilter = ({ mandal, phc, village }) => {
  const filter = { isDeleted: false };
  if (mandal) filter['address.mandal'] = mandal;
  if (phc) filter['address.phc'] = phc;
  if (village) filter['address.village'] = village;
  return filter;
};

/**
 * Build date range match criteria
 */
const buildDateFilter = (field, startDate, endDate) => {
  if (!startDate && !endDate) return {};
  const dateQuery = {};
  if (startDate) dateQuery.$gte = new Date(startDate);
  if (endDate) dateQuery.$lte = new Date(endDate);
  return { [field]: dateQuery };
};

/**
 * Aggregates clinical metrics across the entire district/sub-district
 */
export const getDistrictAggregates = async ({
  mandal,
  phc,
  village,
  startDate,
  endDate,
  suppress = true,
}) => {
  // 1. Resolve matching patient IDs for geographic filtering
  const patientGeoQuery = buildPatientGeoFilter({ mandal, phc, village });
  const matchingPatientIds = await Patient.find(patientGeoQuery).distinct('_id');

  const basePatientMatch = {
    patientId: { $in: matchingPatientIds },
    isDeleted: false,
  };

  const screeningDateFilter = buildDateFilter('createdAt', startDate, endDate);
  const screeningMatch = { ...basePatientMatch, ...screeningDateFilter };
  if (phc) screeningMatch.phcId = phc;

  // 2. Execute Aggregation Queries
  const [
    totalScreenings,
    doctorReviews,
    suspiciousScreenings,
    referrals,
    completedAppointments,
    overdueReferrals,
    biopsiesPending,
    pathologyCompleted,
    clinicianPrecancer,
    clinicianCancer,
    treatmentLinkages,
    lossToFollowUpCount,
    avgReviewTimeResult,
    avgDiagnosisTimeResult,
  ] = await Promise.all([
    // Total Screenings
    Screening.countDocuments(screeningMatch),

    // Doctor Reviews (signed)
    ClinicalReview.countDocuments({
      ...basePatientMatch,
      ...buildDateFilter('signedAt', startDate, endDate),
      status: 'signed',
    }),

    // Suspicious Findings (Referral advised / specialist review / urgent)
    ClinicalReview.countDocuments({
      ...basePatientMatch,
      status: 'signed',
      decision: {
        $in: [
          'refer_to_specialist',
          'specialist_review',
          'urgent_referral',
          'biopsy_recommended',
        ],
      },
    }),

    // Total Referrals
    Referral.countDocuments({
      ...basePatientMatch,
      ...buildDateFilter('createdAt', startDate, endDate),
    }),

    // Completed Appointments
    Appointment.countDocuments({
      ...basePatientMatch,
      ...buildDateFilter('scheduledStart', startDate, endDate),
      status: { $in: ['completed', 'attended'] },
    }),

    // Overdue Referrals
    Referral.countDocuments({
      ...basePatientMatch,
      isEscalated: true,
      status: { $nin: ['assessed', 'cancelled'] },
    }),

    // Biopsies Pending
    Investigation.countDocuments({
      ...basePatientMatch,
      type: { $in: ['biopsy', 'histopathology'] },
      status: { $in: ['advised', 'scheduled', 'performed', 'report_pending'] },
    }),

    // Pathology Completed
    Investigation.countDocuments({
      ...basePatientMatch,
      type: { $in: ['biopsy', 'histopathology'] },
      status: { $in: ['report_received', 'clinician_reviewed'] },
    }),

    // Clinician Confirmed Precancer
    ClinicalConclusion.countDocuments({
      ...basePatientMatch,
      category: 'precancer',
    }),

    // Clinician Confirmed Cancer (Pathology Confirmed)
    ClinicalConclusion.countDocuments({
      ...basePatientMatch,
      category: 'pathology_confirmed_malignancy',
    }),

    // Treatment Linkage Initiated/Completed
    TreatmentLinkage.countDocuments({
      ...basePatientMatch,
      status: { $in: ['initiated', 'in_progress', 'completed'] },
    }),

    // Loss to Follow-up (documented missed reasons or uncontacted)
    MissedAppointmentReason.countDocuments({
      patientId: { $in: matchingPatientIds },
    }),

    // Avg Time to Review in Hours: ClinicalReview.signedAt - Screening.createdAt
    ClinicalReview.aggregate([
      { $match: { ...basePatientMatch, status: 'signed', signedAt: { $exists: true } } },
      {
        $lookup: {
          from: 'screenings',
          localField: 'screeningId',
          foreignField: '_id',
          as: 'screening',
        },
      },
      { $unwind: '$screening' },
      {
        $project: {
          diffHours: {
            $divide: [{ $subtract: ['$signedAt', '$screening.createdAt'] }, 1000 * 3600],
          },
        },
      },
      { $group: { _id: null, avgHours: { $avg: '$diffHours' } } },
    ]),

    // Avg Time to Diagnosis in Days: ClinicalConclusion.signedAt - Screening.createdAt
    ClinicalConclusion.aggregate([
      { $match: { ...basePatientMatch, signedAt: { $exists: true } } },
      {
        $lookup: {
          from: 'screenings',
          localField: 'screeningId',
          foreignField: '_id',
          as: 'screening',
        },
      },
      { $unwind: { path: '$screening', preserveNullAndEmptyArrays: false } },
      {
        $project: {
          diffDays: {
            $divide: [{ $subtract: ['$signedAt', '$screening.createdAt'] }, 1000 * 3600 * 24],
          },
        },
      },
      { $group: { _id: null, avgDays: { $avg: '$diffDays' } } },
    ]),
  ]);

  const rawAvgReview = avgReviewTimeResult[0]?.avgHours;
  const rawAvgDiagnosis = avgDiagnosisTimeResult[0]?.avgDays;

  const rawCounts = {
    totalScreenings,
    doctorReviews,
    suspiciousFindings: suspiciousScreenings,
    referrals,
    completedAppointments,
    overdue: overdueReferrals,
    biopsiesPending,
    pathologyCompleted,
    clinicianConfirmedPrecancer: clinicianPrecancer,
    clinicianConfirmedCancer: clinicianCancer,
    treatmentLinkage: treatmentLinkages,
    lossToFollowUp: lossToFollowUpCount,
    avgTimeToReviewHours: rawAvgReview !== undefined ? Math.round(rawAvgReview * 10) / 10 : null,
    avgTimeToDiagnosisDays: rawAvgDiagnosis !== undefined ? Math.round(rawAvgDiagnosis * 10) / 10 : null,
  };

  if (!suppress) {
    return rawCounts;
  }

  // Apply Small-Cell Suppression (< 5 masked) to count fields
  return {
    totalScreenings: suppressCount(rawCounts.totalScreenings),
    doctorReviews: suppressCount(rawCounts.doctorReviews),
    suspiciousFindings: suppressCount(rawCounts.suspiciousFindings),
    referrals: suppressCount(rawCounts.referrals),
    completedAppointments: suppressCount(rawCounts.completedAppointments),
    overdue: suppressCount(rawCounts.overdue),
    biopsiesPending: suppressCount(rawCounts.biopsiesPending),
    pathologyCompleted: suppressCount(rawCounts.pathologyCompleted),
    clinicianConfirmedPrecancer: suppressCount(rawCounts.clinicianConfirmedPrecancer),
    clinicianConfirmedCancer: suppressCount(rawCounts.clinicianConfirmedCancer),
    treatmentLinkage: suppressCount(rawCounts.treatmentLinkage),
    lossToFollowUp: suppressCount(rawCounts.lossToFollowUp),
    avgTimeToReviewHours: rawCounts.avgTimeToReviewHours,
    avgTimeToDiagnosisDays: rawCounts.avgTimeToDiagnosisDays,
    suppressionPolicy: 'Counts strictly between 1 and 4 are suppressed (< 5) under DPDP Act to prevent re-identification.',
    appliedFilters: { mandal, phc, village, startDate, endDate },
  };
};

/**
 * Exports CSV of aggregates only (zero individual records, zero patient PII)
 */
export const exportDistrictAggregatesCsv = async (filters) => {
  // Aggregate by Mandal
  const mandals = ['Araku Valley', 'Chintapalli', 'Paderu', 'Dumbriguda', 'Ananthagiri'];
  const rows = [];

  // Header row
  rows.push([
    'Mandal',
    'TotalScreenings',
    'DoctorReviews',
    'SuspiciousFindings',
    'Referrals',
    'CompletedAppointments',
    'BiopsiesPending',
    'PathologyCompleted',
    'Precancer',
    'Cancer',
    'TreatmentLinkage',
    'Overdue',
    'LossToFollowUp',
  ].join(','));

  for (const m of mandals) {
    const agg = await getDistrictAggregates({ ...filters, mandal: m, suppress: true });
    rows.push([
      `"${m}"`,
      `"${agg.totalScreenings}"`,
      `"${agg.doctorReviews}"`,
      `"${agg.suspiciousFindings}"`,
      `"${agg.referrals}"`,
      `"${agg.completedAppointments}"`,
      `"${agg.biopsiesPending}"`,
      `"${agg.pathologyCompleted}"`,
      `"${agg.clinicianConfirmedPrecancer}"`,
      `"${agg.clinicianConfirmedCancer}"`,
      `"${agg.treatmentLinkage}"`,
      `"${agg.overdue}"`,
      `"${agg.lossToFollowUp}"`,
    ].join(','));
  }

  return rows.join('\r\n');
};
