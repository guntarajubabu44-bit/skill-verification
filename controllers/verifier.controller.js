import verifierService from '../services/verifier.service.js';
import uploadService from '../services/upload.service.js';
import reviewService from '../services/review.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

export const apply = catchAsync(async (req, res) => {
  const proof = req.file ? await uploadService.uploadFileToStorage(req.file) : null;
  const profile = await verifierService.apply(
    req.user,
    req.body,
    proof && { url: proof.url, publicId: proof.publicId, name: proof.name }
  );
  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Verifier application submitted.',
    data: { profile },
  });
});
export const me = catchAsync(async (req, res) =>
  apiResponse.success(res, { data: { profile: await verifierService.getMe(req.user._id) } })
);
export const updateMe = catchAsync(async (req, res) =>
  apiResponse.success(res, {
    message: 'Verifier profile updated.',
    data: { profile: await verifierService.updateMe(req.user._id, req.body) },
  })
);
export const ratings = catchAsync(async (req, res) =>
  apiResponse.success(res, { data: await reviewService.listVerifierRatings(req.params.id) })
);
export default { apply, me, ratings, updateMe };
