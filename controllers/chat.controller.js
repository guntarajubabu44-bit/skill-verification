import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import chatService from '../services/chat.service.js';

export const rooms = catchAsync(async (req, res) => {
  const rooms = await chatService.listRooms(req.user._id);
  return apiResponse.success(res, { data: { rooms } });
});

export const openRoom = catchAsync(async (req, res) => {
  const room = await chatService.openRoom({ ...req.body, user: req.user });
  return apiResponse.success(res, { data: { room } });
});

export const messages = catchAsync(async (req, res) => {
  const result = await chatService.listMessages({
    roomId: req.params.roomId,
    userId: req.user._id,
    ...req.query,
  });
  return apiResponse.success(res, { data: result });
});

export const sendMessage = catchAsync(async (req, res) => {
  const message = await chatService.sendMessage({
    roomId: req.params.roomId,
    userId: req.user._id,
    ...req.body,
  });
  return apiResponse.success(res, { statusCode: 201, data: { message } });
});

export const read = catchAsync(async (req, res) => {
  const result = await chatService.markRoomRead({
    roomId: req.params.roomId,
    userId: req.user._id,
  });
  return apiResponse.success(res, { data: result });
});

export default { rooms, openRoom, messages, sendMessage, read };
