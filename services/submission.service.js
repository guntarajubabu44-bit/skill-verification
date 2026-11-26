import { Submission } from '../models/submission.model.js';
import { Challenge } from '../models/challenge.model.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { paginate } from '../utils/pagination.js';

/**
 * Check if the user is authorized to read a submission
 * Ownership rules:
 * - Learner: only their own submissions
 * - Verifier: only if assigned to the submission
 * - Admin: can read all
 */
export const checkSubmissionReadAccess = (submission, user) => {
  if (!user) {
    throw new AppError('Authentication required.', 401);
  }

  // Admin has universal read access
  if (user.role === 'admin') {
    return true;
  }

  // Learner can see only their own submissions
  const learnerId = submission.learner._id || submission.learner;
  if (user.role === 'learner' && learnerId.toString() === user._id.toString()) {
    return true;
  }

  // Verifier can read a submission only if assigned to it
  const verifierId = submission.assignedVerifier?._id || submission.assignedVerifier;
  if (user.role === 'verifier' && verifierId && verifierId.toString() === user._id.toString()) {
    return true;
  }

  throw new AppError('You do not have permission to access this submission.', 403);
};

/**
 * Check if the user is authorized to edit a submission
 * Editing rules:
 * - Only the owning learner can edit
 * - Status must be 'draft' or 'revision_requested'
 */
export const checkSubmissionEditAccess = (submission, user) => {
  if (!user) {
    throw new AppError('Authentication required.', 401);
  }

  const learnerId = submission.learner._id || submission.learner;
  if (learnerId.toString() !== user._id.toString()) {
    throw new AppError('You can only edit your own submissions.', 403);
  }

  const editableStatuses = ['draft', 'revision_requested'];
  if (!editableStatuses.includes(submission.status)) {
    throw new AppError(
      `Submission cannot be edited in status '${submission.status}'. Allowed statuses: ${editableStatuses.join(', ')}.`,
      400
    );
  }

  return true;
};

/**
 * Start or retrieve a submission for a challenge
 */
export const createSubmission = async ({
  challengeId,
  learnerUser,
  repoUrl = '',
  liveUrl = '',
  writeup = '',
}) => {
  const challenge = await Challenge.findById(challengeId);
  if (!challenge) {
    throw new AppError(`Challenge with ID '${challengeId}' not found.`, 404);
  }

  if (challenge.status !== 'published' && learnerUser.role !== 'admin') {
    throw new AppError('Submissions are only open for published challenges.', 400);
  }

  // Look up existing submissions by this learner for this challenge
  const existingSubmissions = await Submission.find({
    learner: learnerUser._id,
    challenge: challenge._id,
  }).sort({ attempt: -1 });

  const maxAttempts = env.MAX_SUBMISSION_ATTEMPTS || 3;

  if (existingSubmissions.length > 0) {
    const latestSubmission = existingSubmissions[0];

    // If latest submission is still in editable draft or revision_requested, return it
    if (latestSubmission.status === 'draft') {
      return latestSubmission.populate([
        { path: 'challenge', select: 'title slug difficulty passingScore reviewFee' },
        { path: 'learner', select: 'name email' },
      ]);
    }

    // Check maximum attempts limit
    if (latestSubmission.attempt >= maxAttempts) {
      throw new AppError(
        `Maximum submission attempts (${maxAttempts}) reached for this challenge.`,
        400
      );
    }

    const nextAttempt = latestSubmission.attempt + 1;

    const newSubmission = await Submission.create({
      learner: learnerUser._id,
      challenge: challenge._id,
      attempt: nextAttempt,
      repoUrl,
      liveUrl,
      writeup,
      status: 'draft',
    });

    return newSubmission.populate([
      { path: 'challenge', select: 'title slug difficulty passingScore reviewFee' },
      { path: 'learner', select: 'name email' },
    ]);
  }

  // First attempt
  const submission = await Submission.create({
    learner: learnerUser._id,
    challenge: challenge._id,
    attempt: 1,
    repoUrl,
    liveUrl,
    writeup,
    status: 'draft',
  });

  return submission.populate([
    { path: 'challenge', select: 'title slug difficulty passingScore reviewFee' },
    { path: 'learner', select: 'name email' },
  ]);
};

/**
 * Add uploaded files to an existing draft or revision_requested submission
 */
export const addFilesToSubmission = async (submissionId, filesMeta = [], user) => {
  const submission = await Submission.findById(submissionId);
  if (!submission) {
    throw new AppError(`Submission with ID '${submissionId}' not found.`, 404);
  }

  checkSubmissionEditAccess(submission, user);

  if (submission.files.length + filesMeta.length > 5) {
    throw new AppError('A submission can have at most 5 files attached in total.', 400);
  }

  submission.files.push(...filesMeta);
  await submission.save();

  return submission.populate([
    { path: 'challenge', select: 'title slug difficulty reviewFee' },
    { path: 'learner', select: 'name email' },
  ]);
};

/**
 * Update submission contents (URLs, writeup, or finalize submit)
 */
export const updateSubmission = async (submissionId, updateData, user) => {
  const submission = await Submission.findById(submissionId).populate('challenge');
  if (!submission) {
    throw new AppError(`Submission with ID '${submissionId}' not found.`, 404);
  }

  checkSubmissionEditAccess(submission, user);

  if (updateData.repoUrl !== undefined) {
    submission.repoUrl = updateData.repoUrl.trim();
  }
  if (updateData.liveUrl !== undefined) {
    submission.liveUrl = updateData.liveUrl.trim();
  }
  if (updateData.writeup !== undefined) {
    submission.writeup = updateData.writeup.trim();
  }

  // Final submit action
  if (updateData.submit === true) {
    // Validate that at least something was submitted
    const hasContent =
      submission.repoUrl ||
      submission.liveUrl ||
      submission.writeup ||
      (submission.files && submission.files.length > 0);

    if (!hasContent) {
      throw new AppError(
        'Cannot submit an empty submission. Provide a repository URL, live URL, writeup, or file.',
        400
      );
    }

    // Save snapshot in revision history
    submission.revisionHistory.push({
      attempt: submission.attempt,
      repoUrl: submission.repoUrl,
      liveUrl: submission.liveUrl,
      writeup: submission.writeup,
      files: submission.files,
      submittedAt: new Date(),
      note: updateData.note || 'Submitted for review',
    });

    const reviewFee = submission.challenge?.reviewFee || 0;
    submission.status = reviewFee > 0 ? 'pending_payment' : 'paid';
    submission.submittedAt = new Date();
  }

  await submission.save();

  return submission.populate([
    { path: 'challenge', select: 'title slug difficulty reviewFee passingScore rubric' },
    { path: 'learner', select: 'name email' },
    { path: 'assignedVerifier', select: 'name email' },
  ]);
};

/**
 * Get single submission with ownership and verifier access control
 */
export const getSubmissionById = async (submissionId, user) => {
  const submission = await Submission.findById(submissionId)
    .populate('challenge', 'title slug reviewFee passingScore rubric deliverables skill')
    .populate('learner', 'name email avatarUrl')
    .populate('assignedVerifier', 'name email')
    .populate({ path: 'review', select: '_id status decision score feedback verifier' });

  if (!submission) {
    throw new AppError(`Submission with ID '${submissionId}' not found.`, 404);
  }

  checkSubmissionReadAccess(submission, user);

  return submission;
};

/**
 * List submissions owned by the authenticated learner
 */
export const listMySubmissions = async (user, query = {}) => {
  const { limit, skip, sort, getMeta } = paginate(query, {
    defaultSort: '-createdAt',
  });

  const filter = { learner: user._id };

  if (query.challenge) {
    filter.challenge = query.challenge;
  }
  if (query.status) {
    filter.status = query.status;
  }

  const [submissions, totalDocs] = await Promise.all([
    Submission.find(filter)
      .populate('challenge', 'title slug difficulty passingScore reviewFee')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Submission.countDocuments(filter),
  ]);

  return {
    submissions,
    meta: getMeta(totalDocs),
  };
};

export default {
  createSubmission,
  addFilesToSubmission,
  updateSubmission,
  getSubmissionById,
  listMySubmissions,
  checkSubmissionReadAccess,
  checkSubmissionEditAccess,
};
