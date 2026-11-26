import { Router } from 'express';
import employerController from '../controllers/employer.controller.js';
import { requireApiKey } from '../middleware/apiKey.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { searchCandidatesSchema } from '../validators/employer.validator.js';

const router = Router();
router.get('/search', requireApiKey('search'), validate(searchCandidatesSchema), employerController.search);
router.get('/verify/:credentialId', requireApiKey('verify'), employerController.verify);
export default router;
