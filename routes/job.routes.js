import { Router } from 'express';
import jobController from '../controllers/job.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createJobSchema, shortlistSchema, updateJobSchema } from '../validators/job.validator.js';

const router = Router();
router.get('/matches/me', protect, authorize('learner'), jobController.mine);
router.post('/', protect, authorize('employer'), validate(createJobSchema), jobController.create);
router.patch('/:id', protect, authorize('employer'), validate(updateJobSchema), jobController.update);
router.get('/:id/matches', protect, authorize('employer'), jobController.matches);
router.post('/:id/shortlist', protect, authorize('employer'), validate(shortlistSchema), jobController.shortlist);
router.post('/:id/apply', protect, authorize('learner'), jobController.apply);
export default router;
