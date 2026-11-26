import mongoose from 'mongoose';

const channelPreferenceSchema = new mongoose.Schema(
  {
    inApp: {
      type: Boolean,
      default: true,
    },
    email: {
      type: Boolean,
      default: true,
    },
    push: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const notificationPreferenceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
      index: true,
    },
    channels: {
      reviews: {
        type: channelPreferenceSchema,
        default: () => ({ inApp: true, email: true, push: false }),
      },
      credentials: {
        type: channelPreferenceSchema,
        default: () => ({ inApp: true, email: true, push: false }),
      },
      payments: {
        type: channelPreferenceSchema,
        default: () => ({ inApp: true, email: true, push: false }),
      },
      chat: {
        type: channelPreferenceSchema,
        default: () => ({ inApp: true, email: true, push: false }),
      },
      system: {
        type: channelPreferenceSchema,
        default: () => ({ inApp: true, email: true, push: false }),
      },
      security: {
        type: channelPreferenceSchema,
        default: () => ({ inApp: true, email: true, push: false }),
      },
    },
  },
  {
    timestamps: true,
  }
);

export const NotificationPreference = mongoose.model(
  'NotificationPreference',
  notificationPreferenceSchema
);
export default NotificationPreference;
