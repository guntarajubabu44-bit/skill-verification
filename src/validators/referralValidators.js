import { z } from 'zod';

export const transitionReferralSchema = z.object({
  status: z.enum([
    'created',
    'accepted',
    'appointment_booked',
    'attended',
    'assessed',
    'missed',
    'cancelled',
  ]),
  note: z.string().optional(),
  outcomeId: z.string().optional(),
});

export const acceptReferralSchema = z.object({
  designatedHospitalId: z.string().optional(),
  assignedSpecialistId: z.string().optional(),
});

export const rescheduleSchema = z.object({
  newSlotId: z.string().min(1, 'New slot ID is required for rescheduling'),
});

export const cancelAppointmentSchema = z.object({
  reason: z.string().optional().default('Cancelled by user'),
});

export const recordMissedSchema = z.object({
  reason: z.string().optional().default('Patient failed to attend scheduled referral slot'),
});
