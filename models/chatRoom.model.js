import mongoose from 'mongoose';

const chatRoomSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: {
        values: ['submission', 'direct'],
        message: '{VALUE} is not a valid chat room type',
      },
      default: 'submission',
      index: true,
    },
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      default: null,
      index: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
      },
    ],
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

chatRoomSchema.index({ participants: 1, isActive: 1 });
chatRoomSchema.index({ submission: 1, type: 1 });

export const ChatRoom = mongoose.model('ChatRoom', chatRoomSchema);
export default ChatRoom;
