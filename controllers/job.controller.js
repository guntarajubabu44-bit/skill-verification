import jobService from '../services/job.service.js';
import matchService from '../services/match.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

export const create = catchAsync(async (req, res) => apiResponse.success(res, { statusCode: 201, message: 'Job created.', data: await jobService.createJob(req.user._id, req.body) }));
export const update = catchAsync(async (req, res) => apiResponse.success(res, { message: 'Job updated.', data: await jobService.updateJob(req.user._id, req.params.id, req.body) }));
export const matches = catchAsync(async (req, res) => apiResponse.success(res, { data: await jobService.getJobMatches(req.user._id, req.params.id) }));
export const shortlist = catchAsync(async (req, res) => apiResponse.success(res, { message: 'Candidate shortlisted.', data: await jobService.shortlist(req.user._id, req.params.id, req.body.matchId) }));
export const apply = catchAsync(async (req, res) => apiResponse.success(res, { message: 'Application submitted; your identity is now shared with this employer.', data: await jobService.applyToJob(req.user._id, req.params.id) }));
export const mine = catchAsync(async (req, res) => apiResponse.success(res, { data: await matchService.listMyMatches(req.user._id) }));
export default { apply, create, matches, mine, shortlist, update };
