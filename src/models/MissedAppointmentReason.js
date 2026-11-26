import mongoose from 'mongoose';

export const CODED_MISSED_REASONS = [
  'lack_of_transport',
  'fear_or_stigma',
  'financial_constraint',
  'farming_daily_wage_loss',
  'family_emergency',
  'distance_terrain_barrier',
  'symptom_improved_believed_cured',
  'alternative_traditional_medicine',
  'unreachable_phone_offline',
  'other',
];

const missedAppointmentReasonSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      index: true,
    },
    referralId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      index: true,
    },
    codedReason: {
      type: String,
      enum: CODED_MISSED_REASONS,
      required: true,
    },
    freeTextReason: {
      type: String,
      trim: true,
      required: true,
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    resolutionPlan: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'missed_appointment_reasons',
  }
);

missedAppointmentReasonSchema.index({ codedReason: 1 });

export const MissedAppointmentReason = mongoose.model(
  'MissedAppointmentReason',
  missedAppointmentReasonSchema
);
