import { Router } from 'express';
import portfolioController from '../controllers/portfolio.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { projectSchema, updatePortfolioSchema } from '../validators/portfolio.validator.js';

const router = Router();
router.get('/public/:username', portfolioController.publicView);
router.get('/me', protect, authorize('learner'), portfolioController.me);
router.patch('/me', protect, authorize('learner'), validate(updatePortfolioSchema), portfolioController.update);
router.post('/projects', protect, authorize('learner'), validate(projectSchema), portfolioController.addProject);
router.delete('/projects/:id', protect, authorize('learner'), portfolioController.deleteProject);
export default router;
