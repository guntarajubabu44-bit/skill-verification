import reviewService from '../services/review.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError } from '../utils/appError.js';
import uploadService from '../services/upload.service.js';

export const listAssigned = catchAsync(async (req, res) =>
  apiResponse.success(res, {
    data: { reviews: await reviewService.listAssignedReviews(req.user._id) },
  })
);
export const queue = catchAsync(async (req, res) =>
  apiResponse.success(res, { data: { reviews: await reviewService.listReviewQueue(req.user._id) } })
);
export const get = catchAsync(async (req, res) =>
  apiResponse.success(res, {
    data: { review: await reviewService.getReview(req.params.id, req.user) },
  })
);
export const accept = catchAsync(async (req, res) =>
  apiResponse.success(res, {
    data: { review: await reviewService.acceptReview(req.params.id, req.user) },
  })
);
export const decline = catchAsync(async (req, res) =>
  apiResponse.success(res, {
    message: 'Review declined.',
    data: { review: await reviewService.declineReview(req.params.id, req.user, req.body.reason) },
  })
);
export const addEvidence = catchAsync(async (req, res) => {
  if (!req.file) throw new AppError('Evidence file is required.', 400);
  const file = await uploadService.uploadFileToStorage(req.file);
  const review = await reviewService.addReviewEvidence(req.params.id, req.user, {
    type: 'file',
    url: file.url,
    name: req.body.name || file.name,
    notes: req.body.notes || '',
  });
  return apiResponse.success(res, { message: 'Review evidence added.', data: { review } });
});
export const complete = catchAsync(async (req, res) => {
  const result = await reviewService.completeReview(req.params.id, req.user, req.body);
  return apiResponse.success(res, { data: result });
});
export const submit = catchAsync(async (req, res) => {
  if (req.body.decision === 'approved' && !(req.body.evidence || []).length) {
    throw new AppError('At least one evidence item is required to approve a submission.', 400);
  }
  const result = await reviewService.completeReview(req.params.id, req.user, req.body);
  return apiResponse.success(res, { data: result });
});
export const rate = catchAsync(async (req, res) =>
  apiResponse.success(res, {
    message: 'Review rating saved.',
    data: await reviewService.rateReview(req.params.id, req.user, req.body),
  })
);
export const verifierRatings = catchAsync(async (req, res) =>
  apiResponse.success(res, { data: await reviewService.listVerifierRatings(req.params.id) })
);
export default {
  accept,
  addEvidence,
  complete,
  decline,
  get,
  listAssigned,
  queue,
  rate,
  submit,
  verifierRatings,
};
