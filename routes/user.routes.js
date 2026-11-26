import { Router } from 'express';
import userController from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/user.validator.js';

const router = Router();

// All user routes require authentication
router.use(protect);

// 8. GET /api/v1/users/me
router.get('/me', userController.getMe);

// 9. PATCH /api/v1/users/me
router.patch('/me', validate(updateProfileSchema), userController.updateMe);

// 10. PATCH /api/v1/users/me/password
router.patch('/me/password', validate(changePasswordSchema), userController.changeMyPassword);

export default router;
