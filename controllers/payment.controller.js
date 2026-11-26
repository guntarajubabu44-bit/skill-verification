import paymentService from '../services/payment.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { razorpayProvider } from '../services/payment/index.js';
import { AppError } from '../utils/appError.js';

/**
 * Create a Razorpay payment order for submission review
 * POST /api/v1/payments/orders
 */
export const createOrder = catchAsync(async (req, res) => {
  const result = await paymentService.createOrder({
    submissionId: req.body.submissionId,
    user: req.user,
  });

  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Payment order created successfully',
    data: result,
  });
});

/**
 * Client-side verify and escrow transition
 * POST /api/v1/payments/verify
 */
export const verifyPayment = catchAsync(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const isValid = razorpayProvider.verifyPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!isValid) {
    throw new AppError('Invalid Razorpay payment signature', 400);
  }

  const payment = await paymentService.handlePaymentPaid({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Payment verified and placed in escrow',
    data: { payment },
  });
});

/**
 * Razorpay webhook handler
 * POST /api/v1/payments/webhook
 */
export const webhook = catchAsync(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  if (!signature) {
    throw new AppError('Missing x-razorpay-signature header', 400);
  }

  // Get raw body (supports express.raw Buffer or req.rawBody)
  const rawBody = Buffer.isBuffer(req.body)
    ? req.body
    : req.rawBody || JSON.stringify(req.body);

  const result = await paymentService.handleWebhook(rawBody, signature);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Webhook processed',
    data: result,
  });
});

/**
 * Release payout to verifier when review is completed
 * POST /api/v1/payments/payouts/release
 */
export const releasePayout = catchAsync(async (req, res) => {
  const { paymentId, reviewId } = req.body;

  const result = await paymentService.releasePayout({
    paymentId,
    reviewId,
    actor: req.user,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Payout released from escrow to verifier',
    data: result,
  });
});

/**
 * Refund payment to learner (e.g. unassigned or expired review)
 * POST /api/v1/payments/:id/refund
 */
export const refund = catchAsync(async (req, res) => {
  const payment = await paymentService.refundPayment({
    paymentId: req.params.id,
    actor: req.user,
    reason: req.body?.reason,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Payment refunded successfully',
    data: { payment },
  });
});

/**
 * Transparent payment history with breakdown and timeline
 * GET /api/v1/payments/history
 */
export const getHistory = catchAsync(async (req, res) => {
  const payments = await paymentService.getPaymentHistory({
    user: req.user,
    query: req.query,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Payment history retrieved',
    data: { payments },
  });
});

export default {
  createOrder,
  getHistory,
  refund,
  releasePayout,
  verifyPayment,
  webhook,
};
