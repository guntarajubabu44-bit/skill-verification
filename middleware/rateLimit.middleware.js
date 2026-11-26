import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { RedisWindowStore, closeRateLimitStores } from '../config/rateLimitStore.js';

const createLimiter = ({ prefix, windowMs, limit, message }) => rateLimit({
  windowMs, limit, standardHeaders: 'draft-8', legacyHeaders: false,
  store: new RedisWindowStore(prefix),
  message: { success: false, message },
  skip: () => env.NODE_ENV === 'test',
});

/**
 * Strict Rate Limiter for sensitive authentication endpoints
 * (e.g. login, register, forgot-password)
 */
export const authLimiter = createLimiter({
  prefix: 'rl:auth',
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  message: 'Too many authentication attempts from this IP. Please try again after 15 minutes.',
});

/**
 * IP-based Rate Limiter for public credential verification routes
 */
export const publicVerifyLimiter = createLimiter({
  prefix: 'rl:verify',
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 60,
  message: 'Too many verification requests from this IP. Please try again after 15 minutes.',
});

export const aiLimiter = createLimiter({ prefix: 'rl:ai', windowMs: 60000, limit: 10, message: 'AI request limit exceeded.' });
export const employerLimiter = createLimiter({ prefix: 'rl:employer', windowMs: 60000, limit: 120, message: 'Employer request limit exceeded.' });
export const uploadLimiter = createLimiter({ prefix: 'rl:upload', windowMs: 60 * 60 * 1000, limit: 30, message: 'Upload limit exceeded.' });

export { closeRateLimitStores };
export default { aiLimiter, authLimiter, employerLimiter, publicVerifyLimiter, uploadLimiter };

