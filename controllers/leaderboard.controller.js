import leaderboardService from '../services/leaderboard.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import mongoose from 'mongoose';
import { AppError } from '../utils/appError.js';

const respond = (skillId) => catchAsync(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
  return apiResponse.success(res, { data: await leaderboardService.getLeaderboard({ skillId, page, limit }) });
});
export const global = respond();
export const skill = (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.skillId)) return next(new AppError('Invalid skill ID.', 400));
  return respond(req.params.skillId)(req, res, next);
};
export default { global, skill };
