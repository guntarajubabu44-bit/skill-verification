import { Router } from 'express';
import * as reviewController from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  createReviewSchema,
  amendReviewSchema,
  requestRecaptureSchema,
  createReferralSchema,
} from '../validators/reviewValidators.js';

const router = Router();

// 1. MO Review Queue (Filter by assigned PHC, priority, SLA age)
router.get(
  '/reviews/queue',
  requireAuth,
  requireRole('mo', 'admin'),
  reviewController.getReviewQueueHandler
);

// 2. Submit signed clinical review for a screening
router.post(
  '/screenings/:id/review',
  requireAuth,
  requireRole('mo', 'admin'),
  validate(createReviewSchema),
  reviewController.submitReviewHandler
);

// 3. Amend an existing signed review note
router.post(
  '/reviews/:reviewId/amend',
  requireAuth,
  requireRole('mo', 'admin'),
  validate(amendReviewSchema),
  reviewController.amendReviewHandler
);

// 4. Request image recapture from VHW
router.post(
  '/screenings/:id/request-recapture',
  requireAuth,
  requireRole('mo', 'admin'),
  validate(requestRecaptureSchema),
  reviewController.requestRecaptureHandler
);

// 5. Create referral directly from review
router.post(
  '/screenings/:id/create-referral',
  requireAuth,
  requireRole('mo', 'specialist', 'admin'),
  validate(createReferralSchema),
  reviewController.createReferralFromReviewHandler
);

// 6. Get all historical clinical reviews for a screening
router.get(
  '/screenings/:id/reviews',
  requireAuth,
  requireRole('mo', 'specialist', 'navigator', 'admin'),
  reviewController.getReviewsForScreeningHandler
);

export default router;
