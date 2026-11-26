import mongoose from 'mongoose';
import { domainEvents } from '../utils/events.js';

export const NOTIFICATION_TYPES = [
  'review_assigned',
  'review_accepted',
  'revision_requested',
  'credential_issued',
  'credential_revoked',
  'payment_success',
  'payment_failed',
  'payout_released',
  'job_match',
  'badge_awarded',
  'chat_message',
  'call_scheduled',
  'dispute_update',
  'verifier_approved',
  'system',
];

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    type: {
      type: String,
      enum: {
        values: NOTIFICATION_TYPES,
        message: '{VALUE} is not a valid notification type',
      },
      required: [true, 'Notification type is required'],
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: 200,
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: 1000,
    },
    link: {
      type: String,
      default: '',
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user notification feed queries
notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
notificationSchema.post('save', (notification) => {
  domainEvents.emit('notify:new', notification);
});

export const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
