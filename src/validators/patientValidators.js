import { z } from 'zod';
import { EXPOSURE_TYPES, SYMPTOM_TYPES } from '../models/Patient.js';
import { CONSENT_PURPOSES } from '../models/Consent.js';

export const exposureSchema = z.object({
  type: z.enum(EXPOSURE_TYPES),
  durationYears: z.number().min(0).default(0),
  frequencyPerDay: z.number().min(0).default(0),
  current: z.boolean().default(true),
});

export const symptomSchema = z.object({
  type: z.enum(SYMPTOM_TYPES),
  site: z.string().optional(),
  durationDays: z.number().min(0).default(0),
  notes: z.string().optional(),
});

export const registerPatientSchema = z.object({
  name: z.string().min(2).max(120),
  dob: z.string().datetime().optional(),
  approxAgeYears: z.number().min(0).max(125),
  sex: z.enum(['male', 'female', 'other']),
  phone: z.string().optional(),
  address: z.object({
    village: z.string().min(1),
    habitation: z.string().optional(),
    gramPanchayat: z.string().optional(),
    mandal: z.string().min(1),
    phc: z.string().min(1),
  }),
  exposures: z.array(exposureSchema).optional(),
  symptoms: z.array(symptomSchema).optional(),
  previousHistory: z
    .object({
      pastScreeningCount: z.number().optional(),
      pastReferralsCount: z.number().optional(),
      notes: z.string().optional(),
    })
    .optional(),
  abhaId: z.string().optional(), // Aadhaar is NOT required
  bypassDuplicateCheck: z.boolean().optional(),
  consent: z
    .object({
      purpose: z.enum(CONSENT_PURPOSES).default('examination'),
      language: z.enum(['te', 'en']).default('te'),
      version: z.string().default('1.0'),
      givenBy: z.enum(['patient', 'guardian']).default('patient'),
      guardianName: z.string().optional(),
    })
    .optional(),
});

export const updatePatientSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  approxAgeYears: z.number().min(0).max(125).optional(),
  sex: z.enum(['male', 'female', 'other']).optional(),
  address: z
    .object({
      village: z.string().optional(),
      habitation: z.string().optional(),
      gramPanchayat: z.string().optional(),
      mandal: z.string().optional(),
      phc: z.string().optional(),
    })
    .optional(),
  exposures: z.array(exposureSchema).optional(),
  symptoms: z.array(symptomSchema).optional(),
  previousHistory: z.any().optional(),
  abhaId: z.string().optional(),
});

export const checkDuplicatesSchema = z.object({
  name: z.string().min(1),
  approxAgeYears: z.number().min(0).max(125),
  village: z.string().min(1),
  phone: z.string().optional(),
});

export const recordConsentSchema = z.object({
  purpose: z.enum(CONSENT_PURPOSES),
  language: z.enum(['te', 'en']).default('te'),
  version: z.string().default('1.0'),
  givenBy: z.enum(['patient', 'guardian']).default('patient'),
  guardianName: z.string().optional(),
});

export const withdrawConsentSchema = z.object({
  purpose: z.enum(CONSENT_PURPOSES),
  reason: z.string().optional(),
});
