import { Router } from 'express';
import * as notificationController from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/', notificationController.listNotificationsHandler);
router.patch('/read-all', notificationController.markAllNotificationsReadHandler);
router.patch('/:id/read', notificationController.markNotificationReadHandler);

export default router;