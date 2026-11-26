import { Router } from 'express';
import authController from '../controllers/auth.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';
import { optionalAuth } from '../middleware/optionalAuth.middleware.js';
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '../validators/auth.validator.js';

const router = Router();

// 1. Register new user (learner or employer)
router.post('/register', authLimiter, validate(registerSchema), authController.register);

// 2. Log in existing user
router.post('/login', authLimiter, validate(loginSchema), authController.login);

// 3. Refresh access token with refresh token rotation
router.post('/refresh', authController.refresh);

// 4. Log out user
router.post('/logout', optionalAuth, authController.logout);

// 5. Request password reset email
router.post(
  '/forgot-password',
  authLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

// 6. Reset password with token
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

// 7. Verify email address
router.post('/verify-email', validate(verifyEmailSchema), authController.verifyEmail);

export default router;
