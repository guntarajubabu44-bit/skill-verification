import { Router } from 'express';
import * as screeningController from '../controllers/screeningController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { createScreeningSchema, syncBatchSchema } from '../validators/screeningValidators.js';

const router = Router();

// Stream Image via short-lived signed URL token (public with valid signed token)
router.get('/images/stream', screeningController.streamImageHandler);

// 1. VHW & Patient Screening Routes
router.post(
  '/screenings',
  requireAuth,
  requireRole('vhw', 'mo', 'admin', 'patient'),
  validate(createScreeningSchema),
  screeningController.createScreeningHandler
);

router.get(
  '/screenings/:id',
  requireAuth,
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'admin', 'patient'),
  screeningController.getScreeningByIdHandler
);

// 2. Clinical Image Upload & Signed URL
router.post(
  '/screenings/:id/images',
  requireAuth,
  requireRole('vhw', 'mo', 'admin', 'patient'),
  screeningController.multerUploadMiddleware,
  screeningController.uploadImageHandler
);

router.get(
  '/images/:imageId/signed-url',
  requireAuth,
  requireRole('vhw', 'mo', 'specialist', 'navigator', 'admin', 'patient'),
  screeningController.getSignedUrlHandler
);

// 3. Offline Batch Sync API
router.post(
  '/sync/batch',
  requireAuth,
  requireRole('vhw', 'mo', 'admin'),
  validate(syncBatchSchema),
  screeningController.batchSyncHandler
);

// 4. VHW Task List
router.get(
  '/vhw/tasks',
  requireAuth,
  requireRole('vhw', 'mo', 'admin'),
  screeningController.getVhwTasksHandler
);

export default router;
