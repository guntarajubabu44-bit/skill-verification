import { Router } from 'express';
import express from 'express';
import paymentController from '../controllers/payment.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  createOrderValidator,
  verifyPaymentValidator,
  refundPaymentValidator,
  releasePayoutValidator,
} from '../validators/payment.validator.js';

const router = Router();

// Create Razorpay payment order
router.post(
  '/orders',
  protect,
  authorize('learner', 'admin'),
  validate(createOrderValidator),
  paymentController.createOrder
);

// Client-side payment verification
router.post(
  '/verify',
  protect,
  authorize('learner', 'admin'),
  validate(verifyPaymentValidator),
  paymentController.verifyPayment
);

// Webhook endpoint (Raw body parser configured specifically for this route)
router.post(
  '/webhook',
  express.raw({ type: 'application/json' }),
  paymentController.webhook
);

// Release escrow payout to verifier
router.post(
  '/payouts/release',
  protect,
  authorize('admin', 'verifier'),
  validate(releasePayoutValidator),
  paymentController.releasePayout
);

// Refund payment
router.post(
  '/:id/refund',
  protect,
  authorize('learner', 'admin'),
  validate(refundPaymentValidator),
  paymentController.refund
);

// Transparent payment history with fee breakdown & timeline
router.get('/history', protect, authorize('learner', 'verifier', 'admin'), paymentController.getHistory);

export default router;
