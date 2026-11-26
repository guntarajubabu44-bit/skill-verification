import { Router } from 'express';
import { z } from 'zod';
import notificationController from '../controllers/notification.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const router = Router();
const listQuery = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
  read: z.enum(['true', 'false']).optional(),
  type: z.string().optional(),
});
const preferenceBody = z.object({
  channels: z
    .record(
      z.string(),
      z
        .object({
          inApp: z.boolean().optional(),
          email: z.boolean().optional(),
          push: z.boolean().optional(),
        })
        .partial()
    )
    .refine((value) => Object.keys(value).length > 0, 'At least one preference group is required'),
});

router.use(protect);
router.get('/unread-count', notificationController.unreadCount);
router.get('/preferences', notificationController.getPreferences);
router.patch('/preferences', validate(preferenceBody), notificationController.patchPreferences);
router.patch('/read-all', notificationController.readAll);
router.patch('/:id/read', notificationController.readOne);
router.get('/', validate({ query: listQuery }), notificationController.list);

export default router;
