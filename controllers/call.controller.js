import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import callService from '../services/call.service.js';

export const schedule = catchAsync(async (req, res) => {
  const call = await callService.scheduleCall({ ...req.body, user: req.user });
  return apiResponse.success(res, { statusCode: 201, message: 'Call scheduled.', data: { call } });
});

export const list = catchAsync(async (req, res) => {
  const calls = await callService.listCalls(req.user._id);
  return apiResponse.success(res, { data: { calls } });
});

export const get = catchAsync(async (req, res) => {
  const call = await callService.getCall(req.params.id, req.user._id);
  return apiResponse.success(res, { data: { call } });
});

export const iceServers = catchAsync(async (_req, res) => {
  return apiResponse.success(res, { data: callService.getIceServers() });
});

export const join = catchAsync(async (req, res) => {
  const result = await callService.joinCall(req.params.id, req.user._id);
  return apiResponse.success(res, { data: result });
});

export const leave = catchAsync(async (req, res) => {
  const result = await callService.leaveCall(req.params.id, req.user._id);
  return apiResponse.success(res, { data: result });
});

export const end = catchAsync(async (req, res) => {
  const call = await callService.endCall(req.params.id, req.user._id, req.body.hostNotes || '');
  return apiResponse.success(res, { data: { call } });
});

export default { schedule, list, get, iceServers, join, leave, end };
