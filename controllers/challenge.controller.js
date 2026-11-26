import challengeService from '../services/challenge.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { logAudit } from '../utils/audit.js';

/**
 * List challenges with filtering and search
 * GET /api/v1/challenges
 */
export const getChallenges = catchAsync(async (req, res) => {
  const { challenges, meta } = await challengeService.listChallenges(req.query, req.user);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Challenges retrieved successfully',
    data: { challenges },
    meta,
  });
});

/**
 * Get challenge details by ID or slug
 * GET /api/v1/challenges/:id
 */
export const getChallenge = catchAsync(async (req, res) => {
  const challenge = await challengeService.getChallengeByIdOrSlug(req.params.id, req.user);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Challenge details retrieved successfully',
    data: { challenge },
  });
});

/**
 * Create a new challenge (admin or verifier)
 * POST /api/v1/challenges
 */
export const createChallenge = catchAsync(async (req, res) => {
  const challenge = await challengeService.createChallenge({
    user: req.user,
    ...req.body,
  });

  await logAudit(req, 'CHALLENGE_CREATE', 'Challenge', challenge._id, {
    title: challenge.title,
    skill: challenge.skill,
    difficulty: challenge.difficulty,
  });

  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Challenge created successfully',
    data: { challenge },
  });
});

/**
 * Update challenge by ID (creator or admin)
 * PATCH /api/v1/challenges/:id
 */
export const updateChallenge = catchAsync(async (req, res) => {
  const challenge = await challengeService.updateChallenge(req.params.id, req.body, req.user);

  await logAudit(req, 'CHALLENGE_UPDATE', 'Challenge', challenge._id, {
    updatedFields: Object.keys(req.body),
  });

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Challenge updated successfully',
    data: { challenge },
  });
});

export default {
  getChallenges,
  getChallenge,
  createChallenge,
  updateChallenge,
};
