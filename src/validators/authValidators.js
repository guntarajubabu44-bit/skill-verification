import { z } from 'zod';
import { USER_ROLES } from '../models/User.js';

export const registerSchema = z.object({
  username: z.string().min(3).max(50).regex(/^[a-z0-9._]+$/, 'Username can only contain lowercase letters, numbers, dots, and underscores'),
  email: z.string().email(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  fullName: z.string().min(2).max(120),
  role: z.string().optional(), // If provided and not 'patient', controller returns 403
  preferredLanguage: z.enum(['te', 'en']).optional().default('te'),
});

export const adminCreateStaffSchema = z.object({
  username: z.string().min(3).max(50).regex(/^[a-z0-9._]+$/),
  email: z.string().email(),
  password: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
  fullName: z.string().min(2).max(120),
  role: z.enum(USER_ROLES.filter((r) => r !== 'patient')),
  phcId: z.string().optional(),
  facilityId: z.string().optional(),
  specialty: z.string().optional(),
  preferredLanguage: z.enum(['te', 'en']).optional().default('te'),
});

export const loginSchema = z
  .object({
    identifier: z.string().optional(),
    email: z.string().optional(),
    username: z.string().optional(),
    password: z.string().min(1, 'Password is required'),
    mfaToken: z.string().optional(),
  })
  .refine(
    (data) => Boolean(data.identifier || data.email || data.username),
    {
      message: 'identifier, email, or username is required',
      path: ['identifier'],
    }
  );

export const requestOtpSchema = z.object({
  phone: z.string().min(10, 'Valid 10-digit mobile number is required'),
});

export const verifyOtpSchema = z.object({
  phone: z.string().min(10, 'Valid 10-digit mobile number is required'),
  otp: z.string().min(4, 'OTP must be at least 4 digits'),
});

export const patientRegisterRealtimeSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').optional(),
  fullName: z.string().min(2, 'Full name must be at least 2 characters').optional(),
  phone: z.string().min(10, 'Valid 10-digit mobile number is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  approxAgeYears: z.number().int().min(1).max(120),
  sex: z.enum(['male', 'female', 'other']),
  village: z.string().trim().min(1, 'Village is required'),
  mandal: z.string().trim().min(1, 'Mandal is required'),
  consentAccepted: z.boolean().refine((value) => value, 'Patient consent is required'),
  preferredLanguage: z.enum(['te', 'en']).optional().default('te'),
}).refine((data) => Boolean(data.name || data.fullName), {
  message: 'Patient name is required',
  path: ['name'],
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/)
    .regex(/[a-z]/)
    .regex(/[0-9]/),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  preferredLanguage: z.enum(['te', 'en']).optional(),
  specialty: z.string().optional(),
});

export const mfaVerifySchema = z.object({
  token: z.string().min(6).max(6).regex(/^\d{6}$/, 'MFA token must be exactly 6 digits'),
  userId: z.string().optional(), // For completing login if intermediate token used
});
