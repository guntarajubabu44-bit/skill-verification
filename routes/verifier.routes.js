import { Router } from 'express';
import multer from 'multer';
import verifierController from '../controllers/verifier.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { upload } from '../middleware/upload.middleware.js';
import { applyVerifierSchema, updateVerifierSchema } from '../validators/verifier.validator.js';
import { AppError } from '../utils/appError.js';

const router = Router();
const parseProof = upload.single('proof');
const proofUpload = (req, res, next) =>
  parseProof(req, res, (error) => {
    if (error instanceof multer.MulterError)
      return next(new AppError(`Proof upload failed: ${error.message}`, 400));
    if (error) return next(error);
    if (!req.file) return next(new AppError('Proof of employment is required.', 400));
    if (req.file && !['application/pdf', 'image/png', 'image/jpeg'].includes(req.file.mimetype))
      return next(new AppError('Proof must be a PDF, PNG, or JPG file.', 400));
    next();
  });

router.post(
  '/apply',
  protect,
  proofUpload,
  validate(applyVerifierSchema),
  verifierController.apply
);
router.get('/me', protect, verifierController.me);
router.patch(
  '/me',
  protect,
  authorize('verifier'),
  validate(updateVerifierSchema),
  verifierController.updateMe
);
router.get('/:id/ratings', verifierController.ratings);
export default router;
