import mongoose from 'mongoose';

const followUpTaskSchema = new mongoose.Schema(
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
    referralId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      index: true,
    },
    investigationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Investigation',
      index: true,
    },
    taskType: {
      type: String,
      enum: [
        'appointment_reminder',
        'missed_visit_followup',
        'transport_coordination',
        'investigation_followup',
        'treatment_linkage_followup',
        'post_treatment_check',
      ],
      required: true,
      index: true,
    },
    priority: {
      type: String,
      enum: ['routine', 'urgent', 'emergency'],
      default: 'routine',
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'escalated', 'cancelled'],
      default: 'pending',
      index: true,
    },
    dueDate: {
      type: Date,
      required: true,
      index: true,
    },
    completedAt: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
    },
    escalationLevel: {
      type: Number,
      default: 0, // 0: Navigator, 1: MO, 2: District Admin
      index: true,
    },
    escalatedAt: {
      type: Date,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'follow_up_tasks',
  }
);

followUpTaskSchema.index({ navigatorId: 1, status: 1, dueDate: 1 });
followUpTaskSchema.index({ patientId: 1, status: 1 });

export const FollowUpTask = mongoose.model('FollowUpTask', followUpTaskSchema);
