import { Router } from 'express';
import submissionController from '../controllers/submission.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { uploadSubmissionFiles } from '../middleware/upload.middleware.js';
import { updateSubmissionSchema } from '../validators/submission.validator.js';
import { uploadLimiter } from '../middleware/rateLimit.middleware.js';

const router = Router();

// All submission routes require authentication
router.use(protect);

// GET /api/v1/submissions - List learner's own submissions
router.get('/', authorize('learner', 'verifier', 'admin'), submissionController.getMySubmissions);

// GET /api/v1/submissions/:id - Read single submission (learner/assigned verifier/admin)
router.get('/:id', authorize('learner', 'verifier', 'admin'), submissionController.getSubmission);

// 6. POST /api/v1/submissions/:id/files - Upload deliverables (max 5 files, 10MB each)
router.post('/:id/files', authorize('learner'), uploadLimiter, uploadSubmissionFiles, submissionController.uploadFiles);

// 7. PUT /api/v1/submissions/:id - Edit submission or finalize submit (draft or revision_requested)
router.put('/:id', authorize('learner'), validate(updateSubmissionSchema), submissionController.updateSubmission);

export default router;
