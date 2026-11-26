import { Router } from 'express';
import employerController from '../controllers/employer.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { employerLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { createApiKeySchema, searchCandidatesSchema } from '../validators/employer.validator.js';

const router = Router();
router.use(employerLimiter, protect, authorize('employer'));
router.post('/api-keys', validate(createApiKeySchema), employerController.createKey);
router.delete('/api-keys/:id', employerController.revokeKey);
router.get('/candidates/search', validate(searchCandidatesSchema), employerController.search);
router.get('/verify/:credentialId', employerController.verify);
router.get('/usage', employerController.usage);
export default router;
