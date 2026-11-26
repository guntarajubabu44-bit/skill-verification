import axiosClient from './axiosClient.js';
import { DEMO_DATA_ENABLED, assertDemoDataEnabled } from '../config/dataMode.js';

/**
 * Small-Cell Suppression Rule:
 * Counts strictly between 1 and 4 are suppressed (< 5)
 * under DPDP Act to prevent individual re-identification in tribal hamlets.
 */
export const suppressCount = (count) => {
  if (typeof count !== 'number') return count;
  if (count > 0 && count < 5) {
    return '< 5';
  }
  return count;
};

// Fallback synthetic aggregate data for offline/demo environment
export const FALLBACK_AGGREGATES = {
  totalScreenings: 1420,
  doctorReviews: 1280,
  suspiciousFindings: 142,
  referrals: 118,
  completedAppointments: 94,
  overdue: '< 5', // Suppressed cell (actual value 3)
  biopsiesPending: 18,
  pathologyCompleted: 32,
  clinicianConfirmedPrecancer: 24,
  clinicianConfirmedCancer: '< 5', // Suppressed cell (actual value 4)
  treatmentLinkage: 26,
  lossToFollowUp: '< 5', // Suppressed cell (actual value 2)
  avgTimeToReviewHours: 18.4,
  avgTimeToDiagnosisDays: 11.2,
  suppressionPolicy:
    'Counts strictly between 1 and 4 are suppressed (< 5) under DPDP Act to prevent re-identification.',
  mandalBreakdown: [
    {
      mandal: 'Araku Valley',
      screenings: 390,
      reviews: 350,
      referrals: 34,
      biopsies: 6,
      cancers: '< 5',
    },
    {
      mandal: 'Chintapalli',
      screenings: 310,
      reviews: 280,
      referrals: 28,
      biopsies: 5,
      cancers: '< 5',
    },
    {
      mandal: 'Paderu',
      screenings: 440,
      reviews: 410,
      referrals: 36,
      biopsies: 8,
      cancers: '< 5',
    },
    {
      mandal: 'Dumbriguda',
      screenings: 160,
      reviews: 135,
      referrals: 12,
      biopsies: '< 5',
      cancers: 0,
    },
    {
      mandal: 'Ananthagiri',
      screenings: 120,
      reviews: 105,
      referrals: 8,
      biopsies: '< 5',
      cancers: 0,
    },
  ],
  funnelSteps: [
    { stage: 'Screened at Village', count: 1420, stepOrder: 1 },
    { stage: 'Doctor Reviewed (PHC)', count: 1280, stepOrder: 2 },
    { stage: 'Specialist Referred', count: 118, stepOrder: 3 },
    { stage: 'Consultation Attended', count: 94, stepOrder: 4 },
    { stage: 'Biopsy / Pathology Done', count: 32, stepOrder: 5 },
    { stage: 'Treatment Linked', count: 26, stepOrder: 6 },
  ],
};

/**
 * Fetch District Aggregates
 * @param {Object} filters - { mandal, phc, village, startDate, endDate, suppress }
 */
export const getDistrictAggregates = async (filters = {}) => {
  try {
    const res = await axiosClient.get('/district/aggregates', { params: filters });
    const data = res.data || res;
    // Ensure fallback enrichment if API does not return funnel/breakdown
    if (!data.mandalBreakdown && DEMO_DATA_ENABLED) {
      data.mandalBreakdown = FALLBACK_AGGREGATES.mandalBreakdown;
    }
    if (!data.funnelSteps && DEMO_DATA_ENABLED) {
      data.funnelSteps = FALLBACK_AGGREGATES.funnelSteps;
    }
    return data;
  } catch (error) {
    assertDemoDataEnabled(error);
    // If backend 404/network error, return standard fallback with applied filters
    return {
      ...FALLBACK_AGGREGATES,
      appliedFilters: filters,
    };
  }
};

/**
 * Export District CSV
 * Generates an aggregate-only CSV (zero individual records, zero PII).
 */
export const exportDistrictCsv = async (filters = {}) => {
  try {
    const res = await axiosClient.get('/district/export', {
      params: filters,
      responseType: 'text',
    });
    return res;
  } catch (error) {
    assertDemoDataEnabled(error);
    // Return fallback synthetic CSV with suppressed cells
    const header = [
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
    ].join(',');

    const rows = FALLBACK_AGGREGATES.mandalBreakdown.map((m) =>
      [
        `"${m.mandal}"`,
        `"${m.screenings}"`,
        `"${m.reviews}"`,
        `"${Math.round(m.screenings * 0.1)}"`,
        `"${m.referrals}"`,
        `"${Math.round(m.referrals * 0.8)}"`,
        `"${m.biopsies}"`,
        `"${Math.round(Number(m.biopsies) || 3)}"`,
        `"${Math.round((Number(m.biopsies) || 3) * 0.7)}"`,
        `"${m.cancers}"`,
        `"${Math.round((Number(m.biopsies) || 3) * 0.8)}"`,
        `"< 5"`,
        `"< 5"`,
      ].join(',')
    );

    return [header, ...rows].join('\r\n');
  }
};
