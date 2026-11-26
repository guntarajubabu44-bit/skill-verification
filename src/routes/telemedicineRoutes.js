import { Router } from 'express';
import * as telemedicineController from '../controllers/telemedicineController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  createSlotSchema,
  bookSlotSchema,
  createOutcomeSchema,
} from '../validators/telemedicineValidators.js';

const router = Router();

// 1. Specialist Availability Slots
router.post(
  '/specialist/slots',
  requireAuth,
  requireRole('specialist', 'admin'),
  validate(createSlotSchema),
  telemedicineController.createSlotHandler
);

router.get('/specialist/slots', requireAuth, telemedicineController.listSlotsHandler);

// 2. Specialist Assigned Cases
router.get(
  '/specialist/assigned-cases',
  requireAuth,
  requireRole('specialist', 'admin'),
  telemedicineController.getAssignedCasesHandler
);

// 3. Appointment Booking (Atomic Slot Claim)
router.post(
  '/appointments/book',
  requireAuth,
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'patient', 'admin'),
  validate(bookSlotSchema),
  telemedicineController.bookSlotHandler
);

// 4. Video Room Token Generation (Short-Lived, Participant Checked)
router.get(
  '/appointments/:id/video-token',
  requireAuth,
  telemedicineController.generateVideoTokenHandler
);

// 5. Specialist Consultation Outcome
router.post(
  '/appointments/:id/outcome',
  requireAuth,
  requireRole('specialist', 'admin'),
  validate(createOutcomeSchema),
  telemedicineController.recordOutcomeHandler
);

export default router;
