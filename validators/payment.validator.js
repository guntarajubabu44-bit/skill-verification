import { z } from 'zod';

export const createOrderValidator = z.object({
  submissionId: z.string().min(1, 'Submission ID is required'),
});

export const verifyPaymentValidator = z.object({
  razorpayOrderId: z.string().min(1, 'Razorpay order ID is required'),
  razorpayPaymentId: z.string().min(1, 'Razorpay payment ID is required'),
  razorpaySignature: z.string().min(1, 'Razorpay signature is required'),
});

export const refundPaymentValidator = z.object({
  reason: z.string().min(3, 'Reason must be at least 3 characters long').optional(),
});

export const releasePayoutValidator = z
  .object({
    paymentId: z.string().optional(),
    reviewId: z.string().optional(),
  })
  .refine((data) => data.paymentId || data.reviewId, {
    message: 'Either paymentId or reviewId must be provided',
  });

export default {
  createOrderValidator,
  verifyPaymentValidator,
  refundPaymentValidator,
  releasePayoutValidator,
};
