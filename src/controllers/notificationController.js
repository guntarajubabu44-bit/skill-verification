import { Notification } from '../models/Notification.js';
import { ApiError } from '../utils/apiError.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const listNotificationsHandler = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      recipientId: req.user._id,
      channel: 'in_app',
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return sendSuccess(res, notifications);
  } catch (error) {
    next(error);
  }
};

export const markNotificationReadHandler = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user._id, channel: 'in_app' },
      { $set: { isRead: true } },
      { new: true }
    ).lean();

    if (!notification) {
      throw ApiError.notFound('NOTIFICATION_NOT_FOUND', 'Notification not found.');
    }

    return sendSuccess(res, notification);
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsReadHandler = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipientId: req.user._id, channel: 'in_app', isRead: false },
      { $set: { isRead: true } }
    );

    return sendSuccess(res, { modifiedCount: result.modifiedCount });
  } catch (error) {
    next(error);
  }
};