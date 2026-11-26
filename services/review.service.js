import { Review } from '../models/review.model.js';
import { Submission } from '../models/submission.model.js';
import { AppError } from '../utils/appError.js';
import { DOMAIN_EVENTS, domainEvents } from '../utils/events.js';
import { logAudit } from '../utils/audit.js';
import credentialService from './credential.service.js';
import { ReviewRating } from '../models/reviewRating.model.js';
import { VerifierProfile } from '../models/verifierProfile.model.js';

export const listAssignedReviews = (verifierId) =>
  Review.find({ verifier: verifierId, status: { $in: ['assigned', 'accepted', 'in_progress'] } })
    .populate('submission', 'repoUrl liveUrl writeup files status learner')
    .populate('challenge', 'title skill difficulty passingScore rubric')
    .populate('learner', 'name avatarUrl')
    .sort({ createdAt: 1 });

export const listReviewQueue = async (verifierId) => {
  const reviews = await Review.find({
    verifier: verifierId,
    status: { $in: ['assigned', 'accepted', 'in_progress', 'revision_requested', 'completed'] },
  })
    .populate('submission', 'repoUrl liveUrl writeup files status learner')
    .populate('challenge', 'title skill difficulty passingScore rubric')
    .populate('learner', 'name avatarUrl')
    .sort({ createdAt: 1 });
  return reviews.map((review) => ({
    ...review.toObject(),
    acceptDeadline: new Date(review.createdAt.getTime() + 24 * 60 * 60 * 1000),
    deadline: new Date(review.createdAt.getTime() + 72 * 60 * 60 * 1000),
  }));
};

export const getReview = async (reviewId, verifier) => {
  const review = await Review.findOne({ _id: reviewId, verifier: verifier._id })
    .populate('submission', 'repoUrl liveUrl writeup files status learner')
    .populate('challenge', 'title skill difficulty passingScore rubric deliverables')
    .populate('learner', 'name avatarUrl');
  if (!review) throw new AppError('Assigned review not found.', 404);
  return review;
};

export const addReviewEvidence = async (reviewId, verifier, evidence) => {
  const review = await Review.findOne({ _id: reviewId, verifier: verifier._id });
  if (!review) throw new AppError('Assigned review not found.', 404);
  if (!['accepted', 'in_progress'].includes(review.status))
    throw new AppError('Evidence can only be added to an active review.', 409);
  review.evidence.push(evidence);
  await review.save();
  return review;
};

export const declineReview = async (reviewId, verifier, reason) => {
  const review = await Review.findOne({ _id: reviewId, verifier: verifier._id });
  if (!review) throw new AppError('Assigned review not found.', 404);
  if (review.status !== 'assigned')
    throw new AppError('Only an unaccepted assignment can be declined.', 409);
  review.status = 'declined';
  review.feedback = reason;
  await review.save();
  await VerifierProfile.updateOne({ user: verifier._id }, { $inc: { activeReviews: -1 } });
  return review;
};

export const rateReview = async (reviewId, learner, { rating, comment = '' }) => {
  const review = await Review.findOne({ _id: reviewId, learner: learner._id, status: 'completed' });
  if (!review) throw new AppError('Completed review not found.', 404);
  const result = await ReviewRating.findOneAndUpdate(
    { review: review._id },
    { review: review._id, learner: learner._id, verifier: review.verifier, rating, comment },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  const aggregate = await ReviewRating.aggregate([
    { $match: { verifier: review.verifier } },
    { $group: { _id: '$verifier', rating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const stats = aggregate[0] || { rating: 0, count: 0 };
  await VerifierProfile.updateOne(
    { user: review.verifier },
    { $set: { rating: stats.rating, ratingCount: stats.count } }
  );
  return result;
};

export const listVerifierRatings = async (verifierId) => {
  const [profile, reviews] = await Promise.all([
    VerifierProfile.findOne({ user: verifierId }).select('rating ratingCount'),
    ReviewRating.find({ verifier: verifierId })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('learner', 'name'),
  ]);
  return {
    rating: profile?.rating || 0,
    ratingCount: profile?.ratingCount || 0,
    reviews: reviews.map((r) => ({
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      learnerName: r.learner?.name,
    })),
  };
};

export const acceptReview = async (reviewId, verifier) => {
  const review = await Review.findOne({ _id: reviewId, verifier: verifier._id });
  if (!review) throw new AppError('Assigned review not found.', 404);
  if (review.status !== 'assigned') throw new AppError('Review is not awaiting acceptance.', 409);
  review.status = 'accepted';
  await review.save();
  domainEvents.emit(DOMAIN_EVENTS.REVIEW_ACCEPTED, {
    reviewId: review._id,
    verifierId: verifier._id,
    learnerId: review.learner,
  });
  return review;
};

export const completeReview = async (reviewId, verifier, input) => {
  const review = await Review.findOne({ _id: reviewId, verifier: verifier._id });
  if (!review) throw new AppError('Assigned review not found.', 404);
  if (!['accepted', 'in_progress'].includes(review.status))
    throw new AppError('Accept this review before completing it.', 409);
  review.decision = input.decision;
  review.score = input.score;
  review.feedback = input.feedback;
  review.rubricScores = input.rubricScores || [];
  review.evidence = input.evidence || [];
  review.status = input.decision === 'revision_requested' ? 'revision_requested' : 'completed';
  review.completedAt = new Date();
  await review.save();
  const submission = await Submission.findById(review.submission);
  if (!submission) throw new AppError('Submission not found.', 404);
  submission.status =
    input.decision === 'approved'
      ? 'approved'
      : input.decision === 'rejected'
        ? 'rejected'
        : 'revision_requested';
  await submission.save();
  await VerifierProfile.updateOne(
    { user: verifier._id, activeReviews: { $gt: 0 } },
    { $inc: { activeReviews: -1, reviewsCompleted: 1 } }
  );
  let credential = null;
  if (input.decision === 'approved')
    credential = await credentialService.issueCredential(review._id);
  await logAudit({
    actorId: verifier._id,
    action: 'REVIEW_COMPLETED',
    entityType: 'Review',
    entityId: review._id,
    meta: { decision: review.decision, score: review.score },
  });
  domainEvents.emit(DOMAIN_EVENTS.REVIEW_COMPLETED, {
    reviewId: review._id,
    decision: review.decision,
    learnerId: review.learner,
  });
  return { review, credential };
};

export default {
  addReviewEvidence,
  acceptReview,
  completeReview,
  declineReview,
  getReview,
  listAssignedReviews,
  listReviewQueue,
  listVerifierRatings,
  rateReview,
};
