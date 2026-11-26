import mongoose from 'mongoose';

const callParticipantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    joinTokenHash: { type: String, default: '' },
    tokenExpiresAt: { type: Date, default: null },
    joinedAt: { type: Date, default: null },
    leftAt: { type: Date, default: null },
    micEnabled: { type: Boolean, default: true },
    cameraEnabled: { type: Boolean, default: true },
    screenSharing: { type: Boolean, default: false },
  },
  { _id: false }
);

const callSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: true,
      index: true,
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      default: null,
      index: true,
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    participants: { type: [callParticipantSchema], required: true },
    roomId: { type: String, required: true, unique: true },
    scheduledAt: { type: Date, required: true, index: true },
    durationMinutes: { type: Number, default: 60, min: 10, max: 180 },
    status: {
      type: String,
      enum: ['upcoming', 'live', 'completed', 'cancelled'],
      default: 'upcoming',
      index: true,
    },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    hostNotes: { type: String, default: '', maxlength: 4000 },
  },
  { timestamps: true }
);

callSchema.index({ 'participants.user': 1, scheduledAt: -1 });
callSchema.index({ status: 1, scheduledAt: 1 });

export const Call = mongoose.model('Call', callSchema);
export default Call;
