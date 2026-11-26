import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import notificationService from '../services/notification.service.js';

export const list = catchAsync(async (req, res) => {
  const result = await notificationService.getNotifications(req.user._id, req.query);
  const { notifications, ...meta } = result;
  return apiResponse.success(res, { data: { notifications }, meta });
});

export const unreadCount = catchAsync(async (req, res) => {
  const count = await notificationService.getUnreadCount(req.user._id);
  return apiResponse.success(res, { data: { count } });
});

export const readOne = catchAsync(async (req, res) => {
  const notification = await notificationService.markRead(req.user._id, req.params.id);
  return apiResponse.success(res, { data: { notification } });
});

export const readAll = catchAsync(async (req, res) => {
  const result = await notificationService.markAllRead(req.user._id);
  return apiResponse.success(res, { data: result });
});

export const getPreferences = catchAsync(async (req, res) => {
  const preferences = await notificationService.getPreferences(req.user._id);
  return apiResponse.success(res, { data: { preferences } });
});

export const patchPreferences = catchAsync(async (req, res) => {
  const preferences = await notificationService.updatePreferences(
    req.user._id,
    req.body.channels || {}
  );
  return apiResponse.success(res, { data: { preferences } });
});

export default { list, unreadCount, readOne, readAll, getPreferences, patchPreferences };
