import { Router } from 'express';
import * as referralController from '../controllers/referralController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  transitionReferralSchema,
  acceptReferralSchema,
  rescheduleSchema,
  cancelAppointmentSchema,
  recordMissedSchema,
} from '../validators/referralValidators.js';

const router = Router();

// 1. Facilities & Specialties Search (Public / Authenticated)
router.get('/facilities', referralController.searchFacilitiesHandler);
router.get('/specialties', referralController.listSpecialtiesHandler);

// 2. Referral State Machine Transitions
router.patch(
  '/referrals/:id/status',
  requireAuth,
  validate(transitionReferralSchema),
  referralController.transitionReferralHandler
);

// 3. Hospital Actions: Accept, Record Attendance, Record Missed
router.post(
  '/referrals/:id/accept',
  requireAuth,
  requireRole('specialist', 'mo', 'navigator', 'admin'),
  validate(acceptReferralSchema),
  referralController.acceptReferralHandler
);

router.post(
  '/referrals/:id/attendance',
  requireAuth,
  requireRole('specialist', 'navigator', 'diagnostic_staff', 'admin'),
  referralController.recordAttendanceHandler
);

router.post(
  '/referrals/:id/missed',
  requireAuth,
  requireRole('specialist', 'navigator', 'admin'),
  validate(recordMissedSchema),
  referralController.recordMissedVisitHandler
);

// 4. Appointment Reschedule / Cancel within Policy
router.post(
  '/appointments/:id/reschedule',
  requireAuth,
  validate(rescheduleSchema),
  referralController.rescheduleAppointmentHandler
);

router.post(
  '/appointments/:id/cancel',
  requireAuth,
  validate(cancelAppointmentSchema),
  referralController.cancelAppointmentHandler
);

// 5. Bilingual Referral Slip & Server-Side PDF Stream
router.get(
  '/referrals/:id/slip',
  requireAuth,
  referralController.getReferralSlipHandler
);

router.get(
  '/referrals/:id/slip/pdf',
  requireAuth,
  referralController.getReferralSlipPdfHandler
);

// 6. Overdue Escalation Engine
router.post(
  '/referrals/escalations/run',
  requireAuth,
  requireRole('admin', 'district_admin', 'navigator'),
  referralController.triggerOverdueEscalationsHandler
);

export default router;
