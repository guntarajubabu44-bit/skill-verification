import { Router } from 'express';
import badgeController from '../controllers/badge.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';

const router = Router();
router.get('/', badgeController.all);
router.get('/me', protect, authorize('learner'), badgeController.mine);
export default router;
