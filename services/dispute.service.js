import { Dispute } from '../models/dispute.model.js';
import { Review } from '../models/review.model.js';
import { Submission } from '../models/submission.model.js';
import { AppError } from '../utils/appError.js';

const ACTIVE_STATUSES = ['open', 'under_investigation'];
export const createDispute = async (learner, { reviewId, reason, category, evidence = [] }) => {
  const review = await Review.findById(reviewId);
  if (!review || String(review.learner) !== String(learner._id)) throw new AppError('Completed review not found.', 404);
  if (review.status !== 'completed' || review.decision !== 'rejected') throw new AppError('A dispute may only be raised for a rejected, completed review.', 400);
  const completedAt = review.completedAt || review.updatedAt;
  if (!completedAt || Date.now() - new Date(completedAt).getTime() > 7 * 24 * 60 * 60 * 1000) throw new AppError('The 7-day dispute window has expired.', 400);
  const dispute = new Dispute({
    submission: review.submission, review: review._id, raisedBy: learner._id, against: review.verifier,
    reason, category, evidence,
    timeline: [{ actor: learner._id, action: 'dispute_raised', note: reason }],
  });
  try { await dispute.save(); } catch (error) {
    if (error.code === 11000) throw new AppError('An active dispute already exists for this review.', 409);
    throw error;
  }
  return dispute;
};

export const getDispute = async (id, user) => {
  const dispute = await Dispute.findById(id)
    .populate('raisedBy', 'name avatarUrl').populate('against', 'name avatarUrl')
    .populate('review', 'decision status score feedback completedAt').populate('submission', 'attempt status challenge');
  if (!dispute) throw new AppError('Dispute not found.', 404);
  const isInvolved = [dispute.raisedBy._id, dispute.against._id].some((userId) => String(userId) === String(user._id));
  if (!isInvolved && user.role !== 'admin') throw new AppError('Dispute not found.', 404);
  return dispute;
};

export const resolveDispute = async ({ disputeId, admin, action, note, verifierId }) => {
  const dispute = await Dispute.findById(disputeId);
  if (!dispute || !ACTIVE_STATUSES.includes(dispute.status)) throw new AppError('Active dispute not found.', 404);
  const review = await Review.findById(dispute.review);
  const submission = await Submission.findById(dispute.submission);
  if (action === 'reassign_verifier') {
    if (!verifierId) throw new AppError('verifierId is required to reassign a verifier.', 400);
    const { VerifierProfile } = await import('../models/verifierProfile.model.js');
    const profile = await VerifierProfile.findOne({ user: verifierId, status: 'approved' });
    if (!profile) throw new AppError('An approved verifier must be selected.', 400);
    if (submission) { submission.assignedVerifier = verifierId; submission.status = 'under_review'; await submission.save(); }
  } else if (action === 'override_approve') {
    if (!review || !submission) throw new AppError('Review or submission was not found.', 404);
    review.decision = 'approved'; review.status = 'completed'; review.completedAt = new Date(); await review.save();
    submission.status = 'approved'; await submission.save();
    const { default: credentialService } = await import('./credential.service.js');
    await credentialService.issueCredential(review._id);
  } else if (action === 'refund') {
    const { Payment } = await import('../models/payment.model.js');
    const { default: paymentService } = await import('./payment.service.js');
    const payment = await Payment.findOne({ $or: [{ review: dispute.review }, { submission: dispute.submission }], status: { $in: ['paid', 'held'] } }).sort({ createdAt: -1 });
    if (!payment) throw new AppError('No refundable payment was found for this dispute.', 404);
    await paymentService.refundPayment({ paymentId: payment._id, actor: admin, reason: note });
  }
  const now = new Date();
  dispute.status = action === 'dismiss' ? 'dismissed' : 'resolved';
  dispute.isActive = false;
  dispute.resolution = { action, note, resolvedBy: admin._id, resolvedAt: now };
  dispute.timeline.push({ actor: admin._id, action: `dispute_${dispute.status}`, note });
  await dispute.save();
  return dispute;
};
export default { createDispute, getDispute, resolveDispute };
