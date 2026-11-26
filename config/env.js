import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  TRUST_PROXY: z.coerce.number().int().nonnegative().default(0),
  JSON_BODY_LIMIT: z.string().regex(/^\d+(?:b|kb|mb)$/i).default('1mb'),

  // Database
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),

  // Authentication
  JWT_ACCESS_SECRET: z.string().min(1, 'JWT_ACCESS_SECRET is required'),
  JWT_REFRESH_SECRET: z.string().min(1, 'JWT_REFRESH_SECRET is required'),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),

  // Client
  CLIENT_URL: z.string().default('http://localhost:5173'),
  ERROR_TRACKER_URL: z.string().url().optional(),

  // Redis
  REDIS_URL: z.string().min(1, 'REDIS_URL is required'),

  // Cloudinary
  CLOUDINARY_CLOUD_NAME: z.string().min(1, 'CLOUDINARY_CLOUD_NAME is required'),
  CLOUDINARY_API_KEY: z.string().min(1, 'CLOUDINARY_API_KEY is required'),
  CLOUDINARY_API_SECRET: z.string().min(1, 'CLOUDINARY_API_SECRET is required'),

  // Razorpay
  RAZORPAY_KEY_ID: z.string().min(1, 'RAZORPAY_KEY_ID is required'),
  RAZORPAY_KEY_SECRET: z.string().min(1, 'RAZORPAY_KEY_SECRET is required'),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(1, 'RAZORPAY_WEBHOOK_SECRET is required'),
  PLATFORM_FEE_PERCENT: z.coerce.number().min(0).max(100).default(20),
  GST_PERCENT: z.coerce.number().min(0).max(100).default(18),

  // Gemini AI
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),

  // SMTP
  SMTP_HOST: z.string().min(1, 'SMTP_HOST is required'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().min(1, 'SMTP_USER is required'),
  SMTP_PASS: z.string().min(1, 'SMTP_PASS is required'),
  SMTP_FROM: z.string().min(1, 'SMTP_FROM is required'),

  // Digital Credentials
  CREDENTIAL_SIGNING_PRIVATE_KEY: z.string().min(1, 'CREDENTIAL_SIGNING_PRIVATE_KEY is required'),
  CREDENTIAL_SIGNING_PUBLIC_KEY: z.string().min(1, 'CREDENTIAL_SIGNING_PUBLIC_KEY is required'),
  ANCHOR_ENABLED: z.coerce.boolean().default(false),

  // WebRTC / TURN
  TURN_URL: z.string().min(1, 'TURN_URL is required'),
  TURN_USERNAME: z.string().min(1, 'TURN_USERNAME is required'),
  TURN_CREDENTIAL: z.string().min(1, 'TURN_CREDENTIAL is required'),

  // Submissions
  MAX_SUBMISSION_ATTEMPTS: z.coerce.number().int().positive().default(3),
}).superRefine((values, context) => {
  if (values.NODE_ENV === 'production' && values.CLIENT_URL.split(',').some((origin) => origin.trim() === '*')) {
    context.addIssue({ code: 'custom', path: ['CLIENT_URL'], message: 'Wildcard CORS origins are not allowed in production.' });
  }
});

const parseEnv = () => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errorDetails = result.error.issues
      .map((issue) => ` - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    const message = `[FATAL] Environment validation failed. Missing or invalid required variables:\n${errorDetails}`;
    console.error(message);
    throw new Error(message);
  }

  return result.data;
};

export const env = parseEnv();
export default env;
