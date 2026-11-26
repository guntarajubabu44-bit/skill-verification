import mongoose from 'mongoose';

const slotSchema = new mongoose.Schema(
  {
    specialistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Specialist ID is required for availability slot'],
      index: true,
    },
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
    },
    startTime: {
      type: Date,
      required: [true, 'Slot start time is required'],
      index: true,
    },
    endTime: {
      type: Date,
      required: [true, 'Slot end time is required'],
      index: true,
    },
    status: {
      type: String,
      enum: ['available', 'booked', 'cancelled', 'blocked'],
      default: 'available',
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
    collection: 'slots',
  }
);

// Unique index to prevent duplicate slots starting at the exact same time for the same specialist
slotSchema.index({ specialistId: 1, startTime: 1 }, { unique: true });
slotSchema.index({ specialistId: 1, status: 1, startTime: 1 });

export const Slot = mongoose.model('Slot', slotSchema);
export default Slot;
