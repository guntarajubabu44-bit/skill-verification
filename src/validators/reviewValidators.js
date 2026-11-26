import { z } from 'zod';

export const createReviewSchema = z.object({
  action: z.enum(['agree', 'disagree', 'defer', 'request_recapture', 'request_info']),
  clinicalFindings: z.union([z.string().min(3), z.record(z.any())]),
  decision: z.enum([
    'routine_monitoring',
    'refer_to_specialist',
    'recapture_required',
    'biopsy_recommended',
    'lifestyle_counseling',
    'request_info',
  ]),
  notes: z.string().optional().default(''),
  aiStance: z
    .object({
      aiResultId: z.string().optional(),
      stance: z.enum(['agree', 'disagree', 'defer']).optional(),
      rationale: z.string().optional(),
    })
    .optional(),
});

export const amendReviewSchema = z.object({
  clinicalFindings: z.union([z.string().min(3), z.record(z.any())]),
  decision: z.enum([
    'routine_monitoring',
    'refer_to_specialist',
    'recapture_required',
    'biopsy_recommended',
    'lifestyle_counseling',
    'request_info',
  ]),
  notes: z.string().min(5, 'Amendment reason and clinical justification are required'),
  action: z.enum(['agree', 'disagree', 'defer', 'request_recapture', 'request_info']).optional(),
});

export const requestRecaptureSchema = z.object({
  siteTags: z.array(z.string()).optional().default([]),
  reason: z.string().min(5, 'Reason for image recapture is required'),
  instructionsForVhw: z.string().optional().default(''),
});

export const createReferralSchema = z.object({
  toFacilityId: z.string().optional(),
  toFacilityName: z.string().optional(),
  specialty: z.string().default('oncology'),
  priority: z.enum(['routine', 'urgent', 'emergency']).default('routine'),
  reasonText: z.string().min(5, 'Clinical reason for referral is required'),
});
