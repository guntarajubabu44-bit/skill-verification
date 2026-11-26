import mongoose from 'mongoose';

const messageAttachmentSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      default: 'file',
    },
    size: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const messageReadBySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatRoom',
      required: [true, 'Chat room reference is required'],
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Message sender reference is required'],
      index: true,
    },
    clientId: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: [4000, 'Message cannot exceed 4000 characters'],
    },
    attachments: {
      type: [messageAttachmentSchema],
      default: [],
    },
    readBy: {
      type: [messageReadBySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ room: 1, createdAt: -1 });
messageSchema.index(
  { room: 1, sender: 1, clientId: 1 },
  { unique: true, partialFilterExpression: { clientId: { $type: 'string' } } }
);

export const Message = mongoose.model('Message', messageSchema);
export default Message;
