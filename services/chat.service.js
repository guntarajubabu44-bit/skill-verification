import mongoose from 'mongoose';
import { ChatRoom } from '../models/chatRoom.model.js';
import { Message } from '../models/message.model.js';
import { Submission } from '../models/submission.model.js';
import { Review } from '../models/review.model.js';
import { Notification } from '../models/notification.model.js';
import { domainEvents } from '../utils/events.js';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

const idOf = (value) => value?._id?.toString() || value?.toString();
const isParticipant = (room, userId) =>
  room.participants.some((participant) => idOf(participant) === idOf(userId));

export const getRoomForUser = async (roomId, userId) => {
  if (!mongoose.isValidObjectId(roomId)) throw new AppError('Chat room not found.', 404);
  const room = await ChatRoom.findOne({ _id: roomId, isActive: true }).populate(
    'participants',
    'name avatarUrl'
  );
  if (!room) throw new AppError('Chat room not found.', 404);
  if (!isParticipant(room, userId))
    throw new AppError('You are not a participant in this chat.', 403);
  return room;
};

export const openRoom = async ({ submissionId, reviewId, user }) => {
  if (reviewId) {
    const review = await Review.findById(reviewId).select('submission verifier');
    if (!review) throw new AppError('Review not found.', 404);
    submissionId = review.submission;
  }
  if (!submissionId || !mongoose.isValidObjectId(submissionId))
    throw new AppError('A valid submissionId or reviewId is required.', 400);
  const submission = await Submission.findById(submissionId)
    .populate('challenge', 'title')
    .populate('learner', 'name avatarUrl')
    .populate('assignedVerifier', 'name avatarUrl');
  if (!submission) throw new AppError('Submission not found.', 404);
  const learnerId = idOf(submission.learner);
  const verifierId = idOf(submission.assignedVerifier);
  if (idOf(user._id) !== learnerId && idOf(user._id) !== verifierId) {
    throw new AppError('You are not authorized to open this chat.', 403);
  }
  if (!verifierId) throw new AppError('Chat opens after a verifier has been assigned.', 409);
  const participants = [learnerId, verifierId];
  let room = await ChatRoom.findOne({ submission: submission._id, type: 'submission' });
  if (!room) room = await ChatRoom.create({ submission: submission._id, participants });
  if (!isParticipant(room, user._id))
    throw new AppError('You are not a participant in this chat.', 403);
  return getRoomForUser(room._id, user._id);
};

export const listRooms = async (userId) => {
  const rooms = await ChatRoom.find({ participants: userId, isActive: true })
    .populate({
      path: 'submission',
      select: 'challenge attempt',
      populate: { path: 'challenge', select: 'title' },
    })
    .populate('participants', 'name avatarUrl')
    .sort({ lastMessageAt: -1 });
  return Promise.all(
    rooms.map(async (room) => {
      const [lastMessage, unreadCount] = await Promise.all([
        Message.findOne({ room: room._id }).sort({ createdAt: -1 }).populate('sender', 'name'),
        Message.countDocuments({
          room: room._id,
          sender: { $ne: userId },
          'readBy.user': { $ne: userId },
        }),
      ]);
      const counterpart = room.participants.find(
        (participant) => idOf(participant) !== idOf(userId)
      );
      return { ...room.toObject(), counterpart, lastMessage, unreadCount };
    })
  );
};

export const listMessages = async ({ roomId, userId, cursor, limit = 30 }) => {
  await getRoomForUser(roomId, userId);
  const pageSize = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 30));
  const filter = { room: roomId };
  if (cursor) {
    const [timestamp, messageId] = cursor.split('|');
    const parsedCursor = new Date(timestamp);
    if (Number.isNaN(parsedCursor.getTime()) || !mongoose.isValidObjectId(messageId))
      throw new AppError('Invalid message cursor.', 400);
    filter.$or = [
      { createdAt: { $lt: parsedCursor } },
      { createdAt: parsedCursor, _id: { $lt: messageId } },
    ];
  }
  const items = await Message.find(filter)
    .populate('sender', 'name avatarUrl')
    .sort({ createdAt: -1, _id: -1 })
    .limit(pageSize + 1);
  const hasMore = items.length > pageSize;
  const messages = items.slice(0, pageSize).reverse();
  const first = messages[0];
  const nextCursor =
    hasMore && first ? `${new Date(first.createdAt).toISOString()}|${first._id}` : null;
  return { messages, hasMore, nextCursor };
};

export const sendMessage = async ({ roomId, userId, text = '', attachments = [], clientId }) => {
  const room = await getRoomForUser(roomId, userId);
  if (typeof text !== 'string' || !Array.isArray(attachments))
    throw new AppError('Invalid message content.', 400);
  if ((!text.trim() && attachments.length === 0) || text.length > 4000 || attachments.length > 10)
    throw new AppError('Message text or an attachment is required.', 400);
  if (
    attachments.some(
      (attachment) =>
        !attachment ||
        typeof attachment.url !== 'string' ||
        !/^https?:\/\//i.test(attachment.url) ||
        typeof attachment.name !== 'string' ||
        !attachment.name.trim() ||
        attachment.name.length > 255
    )
  )
    throw new AppError('Attachments must have a name and a secure HTTP(S) URL.', 400);
  if (!clientId || typeof clientId !== 'string' || clientId.length > 100)
    throw new AppError('A valid clientId is required.', 400);
  let message = await Message.findOne({ room: roomId, sender: userId, clientId });
  let created = false;
  if (!message) {
    try {
      message = await Message.create({
        room: roomId,
        sender: userId,
        text,
        attachments,
        clientId,
        readBy: [{ user: userId }],
      });
      created = true;
      room.lastMessageAt = message.createdAt;
      await room.save();
    } catch (error) {
      if (error.code !== 11000) throw error;
      message = await Message.findOne({ room: roomId, sender: userId, clientId });
      if (!message) throw error;
    }
  }
  message = await message.populate('sender', 'name avatarUrl');
  const recipient = room.participants.find((participant) => idOf(participant) !== idOf(userId));
  if (created && recipient) {
    try {
      await Notification.create({
        user: recipient,
        type: 'chat_message',
        title: `New message from ${message.sender.name}`,
        message: (text || 'Sent an attachment').slice(0, 1000),
        link: `/chats?roomId=${roomId}`,
        meta: { roomId: idOf(roomId), messageId: idOf(message._id) },
      });
    } catch (error) {
      logger.warn('chat.notification_create_failed', { message: error.message });
    }
  }
  domainEvents.emit('chat:message:new', message);
  return message;
};

export const markRoomRead = async ({ roomId, userId }) => {
  await getRoomForUser(roomId, userId);
  const at = new Date();
  await Promise.all([
    Message.updateMany(
      { room: roomId, sender: { $ne: userId }, 'readBy.user': { $ne: userId } },
      { $push: { readBy: { user: userId, at } } }
    ),
    Notification.updateMany(
      { user: userId, type: 'chat_message', 'meta.roomId': idOf(roomId), read: false },
      { $set: { read: true } }
    ),
  ]);
  domainEvents.emit('chat:read:new', { roomId: idOf(roomId), userId: idOf(userId), at });
  return { roomId: idOf(roomId), userId: idOf(userId), at };
};

export default { getRoomForUser, openRoom, listRooms, listMessages, sendMessage, markRoomRead };
