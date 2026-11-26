import disputeService from '../services/dispute.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

export const create = catchAsync(async (req, res) => apiResponse.success(res, { statusCode: 201, message: 'Dispute submitted.', data: await disputeService.createDispute(req.user, req.body) }));
export const getById = catchAsync(async (req, res) => apiResponse.success(res, { data: await disputeService.getDispute(req.params.id, req.user) }));
export default { create, getById };
