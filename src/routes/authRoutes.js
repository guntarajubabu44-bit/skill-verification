import { Router } from 'express';
import * as authController from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  registerSchema,
  adminCreateStaffSchema,
  loginSchema,
  changePasswordSchema,
  updateProfileSchema,
  mfaVerifySchema,
  requestOtpSchema,
  verifyOtpSchema,
  patientRegisterRealtimeSchema,
} from '../validators/authValidators.js';

const router = Router();

// Public Patient Registration (Standard and Real-Time)
router.post('/register', validate(registerSchema), authController.registerHandler);
router.post('/patient-register', validate(patientRegisterRealtimeSchema), authController.patientRegisterRealtimeHandler);

// Real-Time Mobile OTP Authentication
router.post('/request-otp', validate(requestOtpSchema), authController.requestOtpHandler);
router.post('/verify-otp', validate(verifyOtpSchema), authController.verifyOtpHandler);

// Admin-only Staff Creation
router.post(
  '/admin-create-staff',
  requireAuth,
  requireRole('admin'),
  validate(adminCreateStaffSchema),
  authController.adminCreateStaffHandler
);

// Authentication & Session
router.post('/login', validate(loginSchema), authController.loginHandler);
router.post('/refresh', authController.refreshHandler);
router.post('/logout', authController.logoutHandler);
router.post('/logout-all', requireAuth, authController.logoutAllHandler);

// User Profile & Password
router.get('/me', requireAuth, authController.getMeHandler);
router.put('/profile', requireAuth, validate(updateProfileSchema), authController.updateProfileHandler);
router.put('/change-password', requireAuth, validate(changePasswordSchema), authController.changePasswordHandler);

// MFA Setup & Verification
router.post('/mfa/setup', authController.mfaSetupHandler);
router.post('/mfa/verify', validate(mfaVerifySchema), authController.mfaVerifyHandler);

export default router;
