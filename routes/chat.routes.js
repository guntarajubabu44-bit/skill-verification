import { Router } from 'express';
import { z } from 'zod';
import chatController from '../controllers/chat.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';

const router = Router();
const openRoomBody = z
  .object({ submissionId: z.string().optional(), reviewId: z.string().optional() })
  .refine((body) => body.submissionId || body.reviewId, 'submissionId or reviewId is required');
const attachment = z.object({
  url: z
    .string()
    .url()
    .refine((value) => /^https?:\/\//i.test(value), 'Attachment URL must use HTTP or HTTPS'),
  name: z.string().min(1).max(255),
  type: z.string().max(100).optional(),
  size: z.number().nonnegative().optional(),
});
const messageBody = z
  .object({
    clientId: z.string().min(1).max(100),
    text: z.string().max(4000).optional().default(''),
    attachments: z.array(attachment).max(10).optional().default([]),
  })
  .refine(
    (body) => body.text.trim() || body.attachments.length,
    'Message text or an attachment is required'
  );
const messageQuery = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().positive().max(50).optional(),
});

router.use(protect);
router.get('/', chatController.rooms);
router.post('/rooms', validate(openRoomBody), chatController.openRoom);
router.get('/:roomId/messages', validate({ query: messageQuery }), chatController.messages);
router.post('/:roomId/messages', validate(messageBody), chatController.sendMessage);
router.post('/:roomId/read', chatController.read);

export default router;
