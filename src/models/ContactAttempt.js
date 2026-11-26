import mongoose from 'mongoose';

const contactAttemptSchema = new mongoose.Schema(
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
    assignmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'NavigatorAssignment',
      index: true,
    },
    channel: {
      type: String,
      enum: ['phone_call', 'whatsapp', 'sms', 'home_visit', 'vhw_in_person'],
      required: true,
    },
    outcome: {
      type: String,
      enum: [
        'reached_confirmed',
        'reached_reschedule_requested',
        'reached_refused',
        'no_answer',
        'number_invalid',
        'switched_off',
        'family_member_contacted',
      ],
      required: true,
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    nextFollowUpDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'contact_attempts',
  }
);

contactAttemptSchema.index({ patientId: 1, attemptedAt: -1 });

export const ContactAttempt = mongoose.model('ContactAttempt', contactAttemptSchema);
