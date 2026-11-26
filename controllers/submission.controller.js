import submissionService from '../services/submission.service.js';
import uploadService from '../services/upload.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError } from '../utils/appError.js';
import { logAudit } from '../utils/audit.js';

/**
 * Start or retrieve a submission for a challenge
 * POST /api/v1/challenges/:id/submissions
 */
export const createSubmission = catchAsync(async (req, res) => {
  const submission = await submissionService.createSubmission({
    challengeId: req.params.id,
    learnerUser: req.user,
    repoUrl: req.body.repoUrl,
    liveUrl: req.body.liveUrl,
    writeup: req.body.writeup,
  });

  await logAudit(req, 'SUBMISSION_CREATE', 'Submission', submission._id, {
    challenge: submission.challenge?._id || submission.challenge,
    attempt: submission.attempt,
  });

  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Submission created or retrieved successfully',
    data: { submission },
  });
});

/**
 * Upload deliverables/files to a submission
 * POST /api/v1/submissions/:id/files
 */
export const uploadFiles = catchAsync(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new AppError('No files uploaded. Please attach at least one file.', 400);
  }

  // Upload files to storage
  const uploadedFilesMeta = await uploadService.uploadMultipleFiles(req.files);

  // Attach to submission
  const submission = await submissionService.addFilesToSubmission(
    req.params.id,
    uploadedFilesMeta,
    req.user
  );

  await logAudit(req, 'SUBMISSION_FILES_UPLOAD', 'Submission', submission._id, {
    filesCount: uploadedFilesMeta.length,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Files uploaded and attached to submission successfully',
    data: {
      files: submission.files,
      submission,
    },
  });
});

/**
 * Update submission contents (repoUrl, liveUrl, writeup, or finalize submit)
 * PUT /api/v1/submissions/:id
 */
export const updateSubmission = catchAsync(async (req, res) => {
  const submission = await submissionService.updateSubmission(
    req.params.id,
    req.body,
    req.user
  );

  await logAudit(req, 'SUBMISSION_UPDATE', 'Submission', submission._id, {
    submitted: req.body.submit || false,
    status: submission.status,
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: req.body.submit
      ? 'Submission finalized and submitted for review'
      : 'Submission updated successfully',
    data: { submission },
  });
});

/**
 * List submissions owned by the authenticated learner
 * GET /api/v1/submissions
 */
export const getMySubmissions = catchAsync(async (req, res) => {
  const { submissions, meta } = await submissionService.listMySubmissions(
    req.user,
    req.query
  );

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'My submissions retrieved successfully',
    data: { submissions },
    meta,
  });
});

/**
 * Get single submission by ID with strict ownership/verifier access control
 * GET /api/v1/submissions/:id
 */
export const getSubmission = catchAsync(async (req, res) => {
  const submission = await submissionService.getSubmissionById(
    req.params.id,
    req.user
  );

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Submission details retrieved successfully',
    data: { submission },
  });
});

export default {
  createSubmission,
  uploadFiles,
  updateSubmission,
  getMySubmissions,
  getSubmission,
};
