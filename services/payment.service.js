import crypto from 'node:crypto';
import { Payment } from '../models/payment.model.js';
import { Payout } from '../models/payout.model.js';
import { WebhookEvent } from '../models/webhookEvent.model.js';
import { Submission } from '../models/submission.model.js';
import { Review } from '../models/review.model.js';
import { VerifierProfile } from '../models/verifierProfile.model.js';
import { razorpayProvider } from './payment/index.js';
import {
  PAYMENT_TRANSITIONS,
  validateTransition,
} from '../utils/stateMachine.js';
import { AppError } from '../utils/appError.js';
import { logAudit } from '../utils/audit.js';
import { domainEvents, DOMAIN_EVENTS } from '../utils/events.js';
import { env } from '../config/env.js';

/**
 * Calculates fee breakdown from challenge review fee in paise.
 * Never trust client amounts — always derived server-side.
 */
export const calculateFeeBreakdown = (reviewFeePaise) => {
  const fee = Math.round(Number(reviewFeePaise) || 0);
  const platformPercent = Number(env.PLATFORM_FEE_PERCENT) || 20;
  const gstPercent = Number(env.GST_PERCENT) || 18;

  const platformCut = Math.round(fee * (platformPercent / 100));
  const verifierPay = fee - platformCut;
  const gst = Math.round(platformCut * (gstPercent / 100));

  return {
    amountPaise: fee,
    platformFeePaise: platformCut,
    verifierSharePaise: verifierPay,
    breakdown: {
      fee,
      platformCut,
      verifierPay,
      gst,
    },
  };
};

/**
 * Creates a Razorpay order for submission review fee
 */
export const createOrder = async ({ submissionId, user }) => {
  if (!submissionId) {
    throw new AppError('Submission ID is required', 400);
  }

  const submission = await Submission.findById(submissionId).populate('challenge');
  if (!submission) {
    throw new AppError('Submission not found', 404);
  }

  // Ownership verification
  const isOwner = submission.learner.toString() === user._id.toString();
  const isAdmin = user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new AppError('You are not authorized to create a payment order for this submission', 403);
  }

  const challenge = submission.challenge;
  if (!challenge) {
    throw new AppError('Associated challenge not found', 404);
  }

  const reviewFee = challenge.reviewFee;
  if (!reviewFee || reviewFee <= 0) {
    throw new AppError('This challenge is free and does not require a review fee payment', 400);
  }

  // Derive breakdown server-side
  const { amountPaise, platformFeePaise, verifierSharePaise, breakdown } =
    calculateFeeBreakdown(reviewFee);

  // Create Razorpay order
  const razorpayOrder = await razorpayProvider.createOrder({
    amount: amountPaise,
    currency: 'INR',
    receipt: `rcpt_${submission._id}_${Date.now()}`,
    notes: {
      submissionId: submission._id.toString(),
      challengeId: challenge._id.toString(),
      learnerId: submission.learner.toString(),
    },
  });

  // Create Payment record in created status
  const payment = new Payment({
    learner: submission.learner,
    submission: submission._id,
    challenge: challenge._id,
    amountPaise,
    platformFeePaise,
    verifierSharePaise,
    currency: 'INR',
    status: 'created',
    razorpayOrderId: razorpayOrder.id,
    breakdown,
    timeline: [
      {
        status: 'created',
        at: new Date(),
        note: `Order ${razorpayOrder.id} generated for review fee ₹${amountPaise / 100}.`,
      },
    ],
  });

  await payment.save();

  if (submission.status === 'draft') {
    submission.status = 'pending_payment';
    await submission.save();
  }

  return {
    payment,
    razorpayOrder: {
      id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key: env.RAZORPAY_KEY_ID,
    },
  };
};

/**
 * Handles payment verification and escrow placement.
 * Idempotent: returns existing state if already processed.
 */
export const handlePaymentPaid = async ({
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  session = null,
}) => {
  const payment = await Payment.findOne({ razorpayOrderId }).session(session);
  if (!payment) {
    throw new AppError(`Payment with Razorpay order ID ${razorpayOrderId} not found`, 404);
  }

  // Idempotency: already paid or in escrow
  if (['paid', 'held', 'released'].includes(payment.status)) {
    return payment;
  }

  // State Machine transition: created -> paid
  validateTransition(payment.status, 'paid', PAYMENT_TRANSITIONS, 'Payment');
  payment.status = 'paid';
  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.timeline.push({
    status: 'paid',
    at: new Date(),
    note: `Payment ${razorpayPaymentId} verified successfully.`,
  });

  // Immediate transition to escrow hold: paid -> held
  validateTransition(payment.status, 'held', PAYMENT_TRANSITIONS, 'Payment');
  payment.status = 'held';
  payment.timeline.push({
    status: 'held',
    at: new Date(),
    note: 'Funds placed into escrow. Held until review evaluation is finalized.',
  });

  await payment.save({ session });

  // Update submission status to paid
  const submission = await Submission.findById(payment.submission).session(session);
  if (submission) {
    submission.status = 'paid';
    await submission.save({ session });
  }

  // Run automatic verifier assignment algorithm
  await assignVerifierToSubmission(payment.submission, payment, session);

  return payment;
};

/**
 * Automatic Verifier Matching & Assignment
 */
export const assignVerifierToSubmission = async (submissionId, paymentDoc, session = null) => {
  const submission = await Submission.findById(submissionId).populate('challenge').session(session);
  if (!submission) return null;

  // Search for available approved verifier with capacity
  const skillId = submission.challenge?.skill?._id || submission.challenge?.skill;

  const verifierQuery = {
    status: 'approved',
    isAvailable: true,
    $expr: { $lt: ['$activeReviews', '$maxActiveReviews'] },
  };

  if (skillId) {
    verifierQuery.expertise = skillId;
  }

  let verifierProfile = await VerifierProfile.findOne(verifierQuery)
    .sort({ activeReviews: 1, rating: -1 })
    .session(session);

  // If no specialist found, fallback to any available approved verifier
  if (!verifierProfile) {
    verifierProfile = await VerifierProfile.findOne({
      status: 'approved',
      isAvailable: true,
      $expr: { $lt: ['$activeReviews', '$maxActiveReviews'] },
    })
      .sort({ activeReviews: 1, rating: -1 })
      .session(session);
  }

  if (verifierProfile) {
    submission.assignedVerifier = verifierProfile.user;
    submission.status = 'under_review';
    await submission.save({ session });

    verifierProfile.activeReviews = (verifierProfile.activeReviews || 0) + 1;
    await verifierProfile.save({ session });

    if (paymentDoc) {
      paymentDoc.verifier = verifierProfile.user;
      paymentDoc.timeline.push({
        status: 'held',
        at: new Date(),
        note: `Verifier assigned. Review is underway.`,
      });
      await paymentDoc.save({ session });
    }

    let review = await Review.findOne({ submission: submission._id, status: { $in: ['assigned', 'accepted', 'in_progress'] } }).session(session);
    if (!review) {
      review = await Review.create([{
        submission: submission._id,
        challenge: submission.challenge._id || submission.challenge,
        learner: submission.learner,
        verifier: verifierProfile.user,
        decision: 'pending',
        score: 0,
        status: 'assigned',
      }], session ? { session } : undefined).then((created) => created[0]);
    }

    domainEvents.emit(DOMAIN_EVENTS.REVIEW_ASSIGNED, {
      reviewId: review._id,
      verifierId: verifierProfile.user,
      learnerId: submission.learner,
    });

    return verifierProfile.user;
  } else {
    if (paymentDoc) {
      paymentDoc.timeline.push({
        status: 'held',
        at: new Date(),
        note: 'Funds held in escrow. Waiting for matching verifier in assignment queue.',
      });
      await paymentDoc.save({ session });
    }
    if (!session) domainEvents.emit(DOMAIN_EVENTS.VERIFIER_ASSIGNMENT_NEEDED, { submissionId: submission._id });
    return null;
  }
};

/**
 * Processes incoming Razorpay Webhook with raw body validation & idempotency
 */
export const handleWebhook = async (rawBody, signature) => {
  const isValid = razorpayProvider.verifyWebhookSignature(rawBody, signature);
  if (!isValid) {
    throw new AppError('Invalid Razorpay webhook signature', 400);
  }

  const bodyString = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;
  let payload;
  try {
    payload = JSON.parse(bodyString);
  } catch {
    throw new AppError('Invalid JSON in webhook payload', 400);
  }

  const eventType = payload.event;
  const eventId =
    payload.event_id ||
    payload.id ||
    `${eventType}_${payload.payload?.payment?.entity?.id || Date.now()}`;

  // Idempotency: skip already processed webhook events
  const existingEvent = await WebhookEvent.findOne({ eventId });
  if (existingEvent) {
    return { status: 'already_processed', eventId };
  }

  // Record webhook event
  await WebhookEvent.create({
    eventId,
    type: eventType,
    payload,
    processedAt: new Date(),
  });

  // Handle payment capture / order paid events
  if (eventType === 'payment.captured' || eventType === 'order.paid') {
    const paymentEntity = payload.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id || payload.payload?.order?.entity?.id;
    const paymentId = paymentEntity?.id;

    if (orderId) {
      await handlePaymentPaid({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId || 'pay_webhook_captured',
        razorpaySignature: signature,
      });
    }
  }

  return { status: 'success', eventId };
};

/**
 * Release escrowed funds and generate verifier payout
 * When review completes (approved OR rejected after genuine evaluation)
 */
export const releasePayout = async ({ paymentId, reviewId, actor, session = null }) => {
  const query = paymentId
    ? { _id: paymentId }
    : { review: reviewId };

  let payment = await Payment.findOne(query).session(session);

  // Fallback: match by review's submission
  if (!payment && reviewId) {
    const review = await Review.findById(reviewId).session(session);
    if (review) {
      payment = await Payment.findOne({ submission: review.submission }).session(session);
    }
  }

  if (!payment) {
    throw new AppError('Escrow payment not found for payout release', 404);
  }

  if (payment.status !== 'held') {
    throw new AppError(
      `Cannot release payout. Payment is currently in '${payment.status}' state (must be 'held').`,
      400
    );
  }

  // Verify that a completed review exists
  let review;
  if (payment.review) {
    review = await Review.findById(payment.review).session(session);
  } else if (reviewId) {
    review = await Review.findById(reviewId).session(session);
    if (review) payment.review = review._id;
  } else {
    review = await Review.findOne({ submission: payment.submission }).session(session);
    if (review) payment.review = review._id;
  }

  if (!review) {
    throw new AppError('A valid completed review is required before releasing payout funds', 400);
  }

  const isCompletedReview =
    review.status === 'completed' || ['approved', 'rejected'].includes(review.decision);

  if (!isCompletedReview) {
    throw new AppError('Review must be completed before releasing escrow payout', 400);
  }

  const verifierId = payment.verifier || review.verifier;
  if (!verifierId) {
    throw new AppError('No verifier assigned to receive payout', 400);
  }

  // State Machine transition: held -> released
  validateTransition(payment.status, 'released', PAYMENT_TRANSITIONS, 'Payment');
  payment.status = 'released';
  payment.verifier = verifierId;

  // Create Payout ledger record
  const payoutReference = `PO_${crypto.randomBytes(8).toString('hex')}`;
  const payout = new Payout({
    verifier: verifierId,
    payment: payment._id,
    amountPaise: payment.verifierSharePaise,
    status: 'paid',
    method: 'bank_transfer',
    reference: payoutReference,
    paidAt: new Date(),
  });
  await payout.save({ session });

  payment.timeline.push({
    status: 'released',
    at: new Date(),
    note: `Funds released from escrow. Payout of ₹${payment.verifierSharePaise / 100} disbursed to verifier (Ref: ${payoutReference}).`,
  });

  await payment.save({ session });

  await logAudit(actor, 'PAYOUT_RELEASED', 'Payment', payment._id, {
    payoutId: payout._id,
    amountPaise: payment.verifierSharePaise,
    verifier: verifierId,
  });

  return { payment, payout };
};

/**
 * Refund escrow payment back to learner (e.g. unassigned or expired review)
 */
export const refundPayment = async ({ paymentId, actor, reason, session = null }) => {
  const payment = await Payment.findById(paymentId).populate('submission').session(session);
  if (!payment) {
    throw new AppError('Payment not found', 404);
  }

  if (!['paid', 'held'].includes(payment.status)) {
    throw new AppError(`Cannot refund payment in '${payment.status}' status (must be 'paid' or 'held')`, 400);
  }

  // Authorization and refund validity
  const isAdmin = actor?.role === 'admin';
  const isLearner = actor?._id && payment.learner.toString() === actor._id.toString();

  if (!isAdmin && !isLearner) {
    throw new AppError('You are not authorized to refund this payment', 403);
  }

  // Call Razorpay Refund API
  const refundResult = await razorpayProvider.refundPayment({
    paymentId: payment.razorpayPaymentId || 'pay_manual_refund',
    amount: payment.amountPaise,
    notes: { reason: reason || 'Review expired or unassigned' },
  });

  // State Machine transition: held/paid -> refunded
  validateTransition(payment.status, 'refunded', PAYMENT_TRANSITIONS, 'Payment');
  payment.status = 'refunded';
  payment.refundId = refundResult.id;
  payment.timeline.push({
    status: 'refunded',
    at: new Date(),
    note: `Refund of ₹${payment.amountPaise / 100} processed to original payment method. Reason: ${reason || 'Review unassigned or expired'}.`,
  });

  await payment.save({ session });

  // If verifier was assigned, decrement active reviews counter
  if (payment.verifier) {
    await VerifierProfile.updateOne(
      { user: payment.verifier, activeReviews: { $gt: 0 } },
      { $inc: { activeReviews: -1 } }
    ).session(session);
  }

  // Reset submission if requested
  if (payment.submission) {
    payment.submission.status = 'draft';
    await payment.submission.save({ session });
  }

  await logAudit(actor, 'PAYMENT_REFUNDED', 'Payment', payment._id, {
    refundId: refundResult.id,
    amountPaise: payment.amountPaise,
    reason,
  });

  return payment;
};

/**
 * Retrieves payment history transparently displaying breakdown and timeline
 */
export const getPaymentHistory = async ({ user, query = {} }) => {
  const filter = {};

  if (user.role === 'learner') {
    filter.learner = user._id;
  } else if (user.role === 'verifier') {
    filter.verifier = user._id;
  } else if (user.role === 'admin') {
    if (query.learner) filter.learner = query.learner;
    if (query.verifier) filter.verifier = query.verifier;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const payments = await Payment.find(filter)
    .populate('challenge', 'title slug reviewFee')
    .populate('learner', 'name email avatarUrl')
    .populate('verifier', 'name avatarUrl')
    .populate('submission', 'attempt status')
    .sort({ createdAt: -1 });

  return payments;
};

export default {
  assignVerifierToSubmission,
  calculateFeeBreakdown,
  createOrder,
  getPaymentHistory,
  handlePaymentPaid,
  handleWebhook,
  refundPayment,
  releasePayout,
};
