import mongoose from 'mongoose';

const navigatorAssignmentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    navigatorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'reassigned', 'completed', 'closed'],
      default: 'active',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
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
    collection: 'navigator_assignments',
  }
);

navigatorAssignmentSchema.index({ patientId: 1, status: 1 });
navigatorAssignmentSchema.index({ navigatorId: 1, status: 1 });

export const NavigatorAssignment = mongoose.model('NavigatorAssignment', navigatorAssignmentSchema);
