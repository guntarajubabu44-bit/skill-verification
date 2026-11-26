import * as portfolioService from '../services/portfolio.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

export const me = catchAsync(async (req, res) => apiResponse.success(res, { data: await portfolioService.getMyPortfolio(req.user) }));
export const update = catchAsync(async (req, res) => apiResponse.success(res, { message: 'Portfolio updated', data: await portfolioService.updateMyPortfolio(req.user, req.body) }));
export const addProject = catchAsync(async (req, res) => apiResponse.success(res, { statusCode: 201, message: 'Project added', data: await portfolioService.addProject(req.user, req.body) }));
export const deleteProject = catchAsync(async (req, res) => { await portfolioService.deleteProject(req.user, req.params.id); return apiResponse.success(res, { message: 'Project deleted' }); });
export const publicView = catchAsync(async (req, res) => apiResponse.success(res, { data: await portfolioService.getPublicPortfolio(req.params.username) }));

export default { me, update, addProject, deleteProject, publicView };
