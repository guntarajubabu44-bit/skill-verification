import { Router } from 'express';
import * as patientController from '../controllers/patientController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  registerPatientSchema,
  updatePatientSchema,
  checkDuplicatesSchema,
  recordConsentSchema,
  withdrawConsentSchema,
} from '../validators/patientValidators.js';

const router = Router();

// All patient management routes require authentication
router.use(requireAuth);

// Check duplicate candidates
router.post(
  '/check-duplicates',
  requireRole('vhw', 'mo', 'admin'),
  validate(checkDuplicatesSchema),
  patientController.checkDuplicatesHandler
);

// Register new patient
router.post(
  '/',
  requireRole('vhw', 'mo', 'admin'),
  validate(registerPatientSchema),
  patientController.registerPatientHandler
);

// Longitudinal Patient Timeline
router.get(
  '/:id/timeline',
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'admin', 'patient'),
  patientController.getPatientTimelineHandler
);

// Longitudinal Version History (Audit-backed)
router.get(
  '/:id/versions',
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'admin'),
  patientController.getPatientVersionsHandler
);

// Get patient details by ID or patientCode
router.get(
  '/:id',
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'admin', 'patient'),
  patientController.getPatientByIdHandler
);

// Update patient details (bumps version and creates audit entry)
router.put(
  '/:id',
  requireRole('vhw', 'mo', 'admin'),
  validate(updatePatientSchema),
  patientController.updatePatientHandler
);

// Record formal consent
router.post(
  '/:id/consent',
  requireRole('vhw', 'mo', 'admin'),
  validate(recordConsentSchema),
  patientController.recordConsentHandler
);

// Withdraw consent
router.post(
  '/:id/consent/withdraw',
  requireRole('vhw', 'mo', 'admin'),
  validate(withdrawConsentSchema),
  patientController.withdrawConsentHandler
);

// Generate QR Code (Pure Identifier only, ZERO PII)
router.get(
  '/:id/qr',
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'admin', 'patient', 'staff', 'doctor'),
  patientController.getPatientQrHandler
);

// Patient Uploaded Medical Reports
router.post(
  '/:id/reports',
  requireRole('patient', 'admin', 'vhw', 'staff'),
  patientController.uploadReportHandler
);

router.patch(
  '/:id/reports/:reportId/share',
  requireRole('patient', 'admin'),
  patientController.toggleReportSharingHandler
);

router.get(
  '/:id/reports',
  requireRole('patient', 'doctor', 'mo', 'specialist', 'admin', 'staff', 'vhw'),
  patientController.getPatientReportsHandler
);

export default router;
