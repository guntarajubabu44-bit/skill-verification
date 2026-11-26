import badgeService from '../services/badge.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

export const mine = catchAsync(async (req, res) => apiResponse.success(res, { data: await badgeService.getUserBadges(req.user._id) }));
export const all = catchAsync(async (_req, res) => apiResponse.success(res, { data: await badgeService.listBadges() }));
export default { mine, all };
