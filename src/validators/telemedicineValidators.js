import { z } from 'zod';

export const createSlotSchema = z
  .object({
    startTime: z.string().datetime({ message: 'Valid ISO startTime string required' }),
    endTime: z.string().datetime({ message: 'Valid ISO endTime string required' }),
  })
  .refine((data) => new Date(data.endTime) > new Date(data.startTime), {
    message: 'Slot endTime must be strictly after startTime.',
    path: ['endTime'],
  });

export const bookSlotSchema = z.object({
  slotId: z.string().min(1, 'Slot ID is required'),
  patientId: z.string().min(1, 'Patient ID is required'),
  screeningId: z.string().optional(),
  referralId: z.string().optional(),
  type: z.enum(['video', 'physical', 'teleconsultation']).default('video'),
  notes: z.string().optional(),
});

export const createOutcomeSchema = z.object({
  clinicalNotes: z.string().min(10, 'Clinical notes must be at least 10 characters'),
  outcome: z.enum([
    'benign_discharge',
    'periodic_followup',
    'biopsy_required',
    'surgical_evaluation',
    'chemo_radiation_referral',
    'palliative_care',
    'other',
  ]),
  investigationsAdvised: z
    .array(
      z.object({
        testType: z.string().min(2),
        urgency: z.enum(['routine', 'urgent', 'emergency']).default('routine'),
        clinicalNotes: z.string().optional(),
      })
    )
    .optional()
    .default([]),
  followupRecommendation: z
    .object({
      required: z.boolean().default(false),
      intervalDays: z.number().int().positive().optional().default(30),
      instructions: z.string().optional(),
    })
    .optional(),
  nextAction: z.string().min(5, 'Explicit next action is required'),
});
