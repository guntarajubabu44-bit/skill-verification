import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    recipientRole: {
      type: String,
      trim: true,
    },
    channel: {
      type: String,
      enum: ['in_app', 'sms', 'whatsapp'],
      default: 'in_app',
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    messageEn: {
      type: String,
      required: true,
      trim: true,
    },
    messageTe: {
      type: String,
      required: true,
      trim: true,
    },
    priority: {
      type: String,
      enum: ['routine', 'urgent', 'emergency'],
      default: 'routine',
      index: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDispatched: {
      type: Boolean,
      default: true,
    },
    dispatchedAt: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    collection: 'notifications',
  }
);

notificationSchema.index({ recipientId: 1, isRead: 1 });

export const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
