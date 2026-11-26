import { z } from 'zod';
import { CODED_MISSED_REASONS } from '../models/MissedAppointmentReason.js';
import { VALID_CLOSEOUT_REASONS } from '../services/navigatorService.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const assignNavigatorSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  navigatorId: z.string().regex(objectIdRegex, 'Invalid navigator ID format'),
  notes: z.string().optional(),
});

export const contactAttemptSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  channel: z.enum(['phone_call', 'whatsapp', 'sms', 'home_visit', 'vhw_in_person']),
  outcome: z.enum([
    'reached_confirmed',
    'reached_reschedule_requested',
    'reached_refused',
    'no_answer',
    'number_invalid',
    'switched_off',
    'family_member_contacted',
  ]),
  notes: z.string().optional(),
  nextFollowUpDate: z.string().optional(),
});

export const createFollowUpTaskSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  referralId: z.string().regex(objectIdRegex, 'Invalid referral ID format').optional(),
  appointmentId: z.string().regex(objectIdRegex, 'Invalid appointment ID format').optional(),
  investigationId: z.string().regex(objectIdRegex, 'Invalid investigation ID format').optional(),
  taskType: z.enum([
    'appointment_reminder',
    'missed_visit_followup',
    'transport_coordination',
    'investigation_followup',
    'treatment_linkage_followup',
    'post_treatment_check',
  ]),
  priority: z.enum(['routine', 'urgent', 'emergency']).optional(),
  dueDate: z.string().min(1, 'Due date is required'),
  notes: z.string().optional(),
});

export const updateFollowUpTaskSchema = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'escalated', 'cancelled']),
  notes: z.string().optional(),
});

export const requestTransportSupportSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  facilityId: z.string().regex(objectIdRegex, 'Invalid facility ID format'),
  appointmentId: z.string().regex(objectIdRegex, 'Invalid appointment ID format').optional(),
  travelDate: z.string().min(1, 'Travel date is required'),
  transportMode: z.enum([
    'itda_tribal_ambulance',
    '108_ambulance',
    'apsrtc_bus_pass',
    'auto_voucher',
    'tribal_welfare_vehicle',
    'other',
  ]),
  pickupLocation: z.string().optional(),
  escortRequired: z.boolean().optional(),
  escortName: z.string().optional(),
  stipendAmountInr: z.number().optional(),
  notes: z.string().optional(),
});

export const recordMissedReasonSchema = z.object({
  patientId: z.string().regex(objectIdRegex, 'Invalid patient ID format'),
  appointmentId: z.string().regex(objectIdRegex, 'Invalid appointment ID format').optional(),
  referralId: z.string().regex(objectIdRegex, 'Invalid referral ID format').optional(),
  codedReason: z.enum(CODED_MISSED_REASONS),
  freeTextReason: z.string().min(1, 'Free-text reason is required'),
  resolutionPlan: z.string().optional(),
});

export const closeoutPatientSchema = z.object({
  reason: z.enum(VALID_CLOSEOUT_REASONS, {
    errorMap: () => ({ message: 'Invalid patient closeout reason' }),
  }),
  notes: z.string().optional(),
});
