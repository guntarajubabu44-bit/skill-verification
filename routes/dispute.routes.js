import { Router } from 'express';
import disputeController from '../controllers/dispute.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createDisputeSchema } from '../validators/dispute.validator.js';

const router = Router();
router.use(protect);
router.post('/', authorize('learner'), validate(createDisputeSchema), disputeController.create);
router.get('/:id', authorize('learner', 'verifier', 'admin'), disputeController.getById);
export default router;
