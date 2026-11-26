import { Notification } from '../models/notification.model.js';
import { NotificationPreference } from '../models/notificationPreference.model.js';
import { AppError } from '../utils/appError.js';

const preferenceGroups = ['reviews', 'credentials', 'payments', 'chat', 'system'];

export const getNotifications = async (userId, query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(query.limit, 10) || 20));
  const filter = { user: userId };
  if (query.read === 'false') filter.read = false;
  if (query.read === 'true') filter.read = true;
  if (query.type) filter.type = query.type;
  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Notification.countDocuments(filter),
  ]);
  return { notifications, page, limit, total, pages: Math.ceil(total / limit) };
};

export const getUnreadCount = (userId) =>
  Notification.countDocuments({ user: userId, read: false });

export const markRead = async (userId, id) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, user: userId },
    { $set: { read: true } },
    { new: true }
  );
  if (!notification) throw new AppError('Notification not found.', 404);
  return notification;
};

export const markAllRead = async (userId) => {
  const result = await Notification.updateMany(
    { user: userId, read: false },
    { $set: { read: true } }
  );
  return { modifiedCount: result.modifiedCount };
};

export const getPreferences = async (userId) => {
  const preferences = await NotificationPreference.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return preferences;
};

export const updatePreferences = async (userId, changes) => {
  if (changes.security) throw new AppError('Security notification preferences are locked.', 400);
  const updates = {};
  for (const group of preferenceGroups) {
    if (!changes[group]) continue;
    for (const channel of ['inApp', 'email', 'push']) {
      if (typeof changes[group][channel] === 'boolean') {
        updates[`channels.${group}.${channel}`] = changes[group][channel];
      }
    }
  }
  if (!Object.keys(updates).length)
    throw new AppError('No valid notification preferences were supplied.', 400);
  return NotificationPreference.findOneAndUpdate(
    { user: userId },
    { $set: updates, $setOnInsert: { user: userId } },
    { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
  );
};

export default {
  getNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  getPreferences,
  updatePreferences,
};
