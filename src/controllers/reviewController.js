import * as reviewService from '../services/reviewService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getReviewQueueHandler = async (req, res, next) => {
  try {
    const result = await reviewService.getReviewQueue({
      user: req.user,
      filters: req.query,
    });
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};

export const submitReviewHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const review = await reviewService.submitReview({
      screeningId: id,
      reviewData: req.body,
      user: req.user,
    });
    return sendSuccess(res, review, 201);
  } catch (error) {
    next(error);
  }
};

export const amendReviewHandler = async (req, res, next) => {
  try {
    const { reviewId } = req.params;
    const amended = await reviewService.amendReview({
      reviewId,
      amendmentData: req.body,
      user: req.user,
    });
    return sendSuccess(res, amended, 201);
  } catch (error) {
    next(error);
  }
};

export const requestRecaptureHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const review = await reviewService.requestRecapture({
      screeningId: id,
      recaptureData: req.body,
      user: req.user,
    });
    return sendSuccess(res, review, 201);
  } catch (error) {
    next(error);
  }
};

export const createReferralFromReviewHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const referral = await reviewService.createReferralFromReview({
      screeningId: id,
      referralData: req.body,
      user: req.user,
    });
    return sendSuccess(res, referral, 201);
  } catch (error) {
    next(error);
  }
};

export const getReviewsForScreeningHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reviews = await reviewService.getReviewsForScreening(id, req.user);
    return sendSuccess(res, reviews, 200);
  } catch (error) {
    next(error);
  }
};
