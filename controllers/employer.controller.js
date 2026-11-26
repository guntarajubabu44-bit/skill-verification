import apiKeyService from '../services/apiKey.service.js';
import candidateService from '../services/candidate.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

export const createKey = catchAsync(async (req, res) => {
  const created = await apiKeyService.createApiKey(req.user._id, req.body);
  return apiResponse.success(res, { statusCode: 201, message: 'API key created. Copy it now; it will not be shown again.', data: created });
});
export const revokeKey = catchAsync(async (req, res) => apiResponse.success(res, { message: 'API key revoked.', data: await apiKeyService.revokeApiKey(req.user._id, req.params.id) }));
export const usage = catchAsync(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
  return apiResponse.success(res, { data: await apiKeyService.getUsage(req.user._id, { apiKey: req.query.apiKey, page, limit }) });
});
export const search = catchAsync(async (req, res) => apiResponse.success(res, { data: await candidateService.searchCandidates({ ...req.query, skills: req.query.skills ? (Array.isArray(req.query.skills) ? req.query.skills : req.query.skills.split(',').map((item) => item.trim()).filter(Boolean)) : [] }) }));
export const verify = catchAsync(async (req, res) => apiResponse.success(res, { data: await candidateService.verifyForEmployer(req.params.credentialId) }));
export default { createKey, revokeKey, search, usage, verify };
