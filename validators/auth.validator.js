import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters long')
      .max(100, 'Name cannot exceed 100 characters'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .max(100, 'Password cannot exceed 100 characters'),
    role: z
      .enum(['learner', 'employer'], {
        errorMap: () => ({
          message: 'Role must be either learner or employer for public registration.',
        }),
      })
      .optional()
      .default('learner'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
};

export const forgotPasswordSchema = {
  body: z.object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
  }),
};

export const resetPasswordSchema = {
  body: z.object({
    token: z.string().trim().min(1, 'Reset token is required'),
    password: z.string().min(8, 'New password must be at least 8 characters long'),
  }),
};

export const verifyEmailSchema = {
  body: z
    .object({
      token: z.string().trim().min(1, 'Verification token is required'),
    })
    .optional(),
  query: z
    .object({
      token: z.string().trim().min(1, 'Verification token is required').optional(),
    })
    .optional(),
};

export default {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
};
