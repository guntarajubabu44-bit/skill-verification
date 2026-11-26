import { Router } from 'express';
import credentialController from '../controllers/credential.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { optionalAuth } from '../middleware/optionalAuth.middleware.js';
import { publicVerifyLimiter } from '../middleware/rateLimit.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  issueCredentialValidator,
  revokeCredentialValidator,
} from '../validators/credential.validator.js';

const router = Router();

router.get('/', protect, authorize('learner'), credentialController.listMine);

// Issue credential (Verifier who approved or Admin)
router.post(
  '/issue',
  protect,
  authorize('verifier', 'admin'),
  validate(issueCredentialValidator),
  credentialController.issue
);

// Get cryptographic proof packet
router.get('/:id/proof', publicVerifyLimiter, credentialController.getProof);

// Revoke credential (Admin only)
router.post(
  '/:id/revoke',
  protect,
  authorize('admin', 'verifier'),
  validate(revokeCredentialValidator),
  credentialController.revoke
);

// Get credential by ID or public credentialId
router.get('/:id', publicVerifyLimiter, optionalAuth, credentialController.getById);

export default router;
