import { Router } from 'express';
import multer from 'multer';
import * as investigationController from '../controllers/investigationController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  orderInvestigationSchema,
  updateInvestigationStatusSchema,
  reviewInvestigationSchema,
  createClinicalConclusionSchema,
  createTreatmentLinkageSchema,
  updateTreatmentStatusSchema,
} from '../validators/investigationValidators.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

const router = Router();

// 1. Investigation Lifecycle & Logistics
router.post(
  '/investigations',
  requireAuth,
  requireRole('mo', 'specialist', 'admin'),
  validate(orderInvestigationSchema),
  investigationController.orderInvestigationHandler
);

router.get(
  '/investigations/:id',
  requireAuth,
  investigationController.getInvestigationByIdHandler
);

router.patch(
  '/investigations/:id/status',
  requireAuth,
  requireRole('diagnostic_staff', 'mo', 'specialist', 'admin'),
  validate(updateInvestigationStatusSchema),
  investigationController.updateInvestigationStatusHandler
);

router.post(
  '/investigations/:id/report',
  requireAuth,
  requireRole('diagnostic_staff', 'mo', 'specialist', 'admin'),
  upload.single('report'),
  investigationController.uploadInvestigationReportHandler
);

router.post(
  '/investigations/:id/review',
  requireAuth,
  requireRole('mo', 'specialist'),
  validate(reviewInvestigationSchema),
  investigationController.reviewInvestigationHandler
);

router.get(
  '/patients/:patientId/investigations',
  requireAuth,
  investigationController.listPatientInvestigationsHandler
);

// 2. Clinical Conclusion (Clinician-only; AI alone blocked)
router.post(
  '/clinical-conclusions',
  requireAuth,
  requireRole('mo', 'specialist'),
  validate(createClinicalConclusionSchema),
  investigationController.createClinicalConclusionHandler
);

router.get(
  '/patients/:patientId/clinical-conclusions',
  requireAuth,
  investigationController.listPatientConclusionsHandler
);

// 3. Treatment Linkages
router.post(
  '/treatment-linkages',
  requireAuth,
  requireRole('mo', 'specialist', 'navigator', 'admin'),
  validate(createTreatmentLinkageSchema),
  investigationController.createTreatmentLinkageHandler
);

router.patch(
  '/treatment-linkages/:id/status',
  requireAuth,
  requireRole('mo', 'specialist', 'navigator', 'admin'),
  validate(updateTreatmentStatusSchema),
  investigationController.updateTreatmentStatusHandler
);

router.get(
  '/patients/:patientId/treatment-linkages',
  requireAuth,
  investigationController.listPatientTreatmentsHandler
);

export default router;
