import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const orderInvestigationSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  referralId: z.string().regex(objectIdRegex, 'Invalid referral ID format').optional(),
  facilityId: z.string().regex(objectIdRegex, 'Invalid facility ID format').optional(),
  type: z.enum(['clinical_reexam', 'biopsy', 'histopathology', 'ct', 'mri', 'other'], {
    errorMap: () => ({ message: 'Invalid investigation type' }),
  }),
  clinicalIndication: z.string().optional(),
  anatomicalSite: z.string().optional(),
});

export const updateInvestigationStatusSchema = z.object({
  targetStatus: z.enum(
    [
      'scheduled',
      'performed',
      'sample_collected',
      'report_pending',
      'report_received',
      'clinician_reviewed',
      'next_action',
      'closed',
      'cancelled',
    ],
    {
      errorMap: () => ({ message: 'Invalid investigation status' }),
    }
  ),
  notes: z.string().optional(),
});

export const reviewInvestigationSchema = z.object({
  clinicalFindings: z.string().min(1, 'Clinical findings are required'),
  decision: z.string().min(1, 'Decision is required'),
  nextAction: z.string().optional(),
});

export const createClinicalConclusionSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  referralId: z.string().regex(objectIdRegex, 'Invalid referral ID format').optional(),
  screeningId: z.string().regex(objectIdRegex, 'Invalid screening ID format').optional(),
  investigationId: z.string().regex(objectIdRegex, 'Invalid investigation ID format').optional(),
  pathologyReportRef: z.string().optional(),
  category: z.enum(
    [
      'screen_positive_abnormality',
      'clinical_suspicion',
      'precancer',
      'pathology_confirmed_malignancy',
    ],
    {
      errorMap: () => ({ message: 'Invalid conclusion category enum' }),
    }
  ),
  anatomicalSite: z.string().min(1, 'Anatomical site is required'),
  clinicalFindings: z.string().min(1, 'Clinical findings are required'),
  icdCode: z.string().optional(),
  staging: z
    .object({
      t: z.string().optional(),
      n: z.string().optional(),
      m: z.string().optional(),
      stageGroup: z.string().optional(),
    })
    .optional(),
  provisionalRecommendation: z.string().optional(),
  source: z.string().optional(),
});

export const createTreatmentLinkageSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  conclusionId: z.string().regex(objectIdRegex, 'Invalid conclusion ID format').optional(),
  facilityId: z.string().regex(objectIdRegex, 'Invalid facility ID format'),
  treatmentType: z.enum([
    'surgery',
    'radiation',
    'chemotherapy',
    'palliative',
    'multimodal',
    'observation_and_followup',
  ]),
  status: z
    .enum(['planned', 'initiated', 'in_progress', 'completed', 'defaulted', 'referred_higher_center'])
    .optional(),
  initiationDate: z.string().min(1, 'Initiation date is required'),
  completionDate: z.string().optional(),
  treatingOncologist: z.string().optional(),
  notes: z.string().optional(),
  regimenDetails: z.string().optional(),
  financialScheme: z.enum(['aarogyasri', 'pmjay', 'out_of_pocket', 'other']).optional(),
});

export const updateTreatmentStatusSchema = z.object({
  status: z.enum([
    'planned',
    'initiated',
    'in_progress',
    'completed',
    'defaulted',
    'referred_higher_center',
  ]),
  completionDate: z.string().optional(),
  notes: z.string().optional(),
});
