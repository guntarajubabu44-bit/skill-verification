import { Router } from 'express';
import reviewController from '../controllers/review.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { completeReviewSchema, declineReviewSchema } from '../validators/review.validator.js';
import { upload } from '../middleware/upload.middleware.js';

const router = Router();
router.get('/queue', protect, authorize('verifier'), reviewController.queue);
router.get('/assigned', protect, authorize('verifier'), reviewController.listAssigned);
router.get('/:id', protect, authorize('verifier'), reviewController.get);
router.post('/:id/accept', protect, authorize('verifier'), reviewController.accept);
router.post(
  '/:id/evidence',
  protect,
  authorize('verifier'),
  upload.single('file'),
  reviewController.addEvidence
);
router.post(
  '/:id/decline',
  protect,
  authorize('verifier'),
  validate(declineReviewSchema),
  reviewController.decline
);
router.post(
  '/:id/submit',
  protect,
  authorize('verifier'),
  validate(completeReviewSchema),
  reviewController.submit
);
router.post(
  '/:id/request-revision',
  protect,
  authorize('verifier'),
  validate(completeReviewSchema),
  reviewController.complete
);
router.patch(
  '/:id/complete',
  protect,
  authorize('verifier'),
  validate(completeReviewSchema),
  reviewController.complete
);
router.post('/:id/rate', protect, authorize('learner'), reviewController.rate);
export default router;
