import { Router } from 'express';
import { z } from 'zod';
import callController from '../controllers/call.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const router = Router();
const scheduleBody = z
  .object({
    submissionId: z.string().optional(),
    reviewId: z.string().optional(),
    scheduledAt: z.string().datetime(),
    durationMinutes: z.coerce.number().int().min(10).max(180).default(60),
  })
  .refine((body) => body.submissionId || body.reviewId, 'submissionId or reviewId is required');
const endBody = z.object({ hostNotes: z.string().max(4000).optional().default('') });

router.use(protect);
router.get('/ice-servers', callController.iceServers);
router.post('/', validate(scheduleBody), callController.schedule);
router.get('/', callController.list);
router.get('/:id', callController.get);
router.post('/:id/join', callController.join);
router.post('/:id/leave', callController.leave);
router.post('/:id/end', validate(endBody), callController.end);

export default router;
