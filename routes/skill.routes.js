import { Router } from 'express';
import skillController from '../controllers/skill.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createSkillSchema } from '../validators/skill.validator.js';

const router = Router();

// GET /api/v1/skills - Public access to skill taxonomy
router.get('/', skillController.getSkills);

// POST /api/v1/skills - Admin / Verifier provisioning
router.post(
  '/',
  protect,
  authorize('admin', 'verifier'),
  validate(createSkillSchema),
  skillController.createSkill
);

export default router;
