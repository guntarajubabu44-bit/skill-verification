import { Router } from 'express';
import challengeController from '../controllers/challenge.controller.js';
import submissionController from '../controllers/submission.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { optionalAuth } from '../middleware/optionalAuth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createChallengeSchema,
  updateChallengeSchema,
} from '../validators/challenge.validator.js';
import { createSubmissionSchema } from '../validators/submission.validator.js';

const router = Router();

// 1. GET /api/v1/challenges - List challenges (optionalAuth adjusts visibility for admin/verifier vs public)
router.get('/', optionalAuth, challengeController.getChallenges);

// 2. GET /api/v1/challenges/:id - Get challenge by ID or slug
router.get('/:id', optionalAuth, challengeController.getChallenge);

// 3. POST /api/v1/challenges - Create new challenge (admin or verifier)
router.post(
  '/',
  protect,
  authorize('admin', 'verifier'),
  validate(createChallengeSchema),
  challengeController.createChallenge
);

// 4. PATCH /api/v1/challenges/:id - Update challenge (creator or admin)
router.patch(
  '/:id',
  protect,
  authorize('admin', 'verifier'),
  validate(updateChallengeSchema),
  challengeController.updateChallenge
);

// 5. POST /api/v1/challenges/:id/submissions - Start submission for challenge
router.post(
  '/:id/submissions',
  protect,
  authorize('learner', 'admin'),
  validate(createSubmissionSchema),
  submissionController.createSubmission
);

export default router;
