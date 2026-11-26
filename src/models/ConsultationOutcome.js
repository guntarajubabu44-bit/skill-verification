import mongoose from 'mongoose';

const consultationOutcomeSchema = new mongoose.Schema(
  {
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: [true, 'Appointment ID is required for consultation outcome'],
      unique: true,
      index: true,
    },
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: [true, 'Screening ID is required'],
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient ID is required'],
      index: true,
    },
    specialistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Specialist ID is required'],
      index: true,
    },
    clinicalNotes: {
      type: String,
      required: [true, 'Specialist clinical consultation notes are required'],
      trim: true,
    },
    outcome: {
      type: String,
      enum: [
        'benign_discharge',
        'periodic_followup',
        'biopsy_required',
        'surgical_evaluation',
        'chemo_radiation_referral',
        'palliative_care',
        'other',
      ],
      required: [true, 'Consultation outcome classification is required'],
    },
    investigationsAdvised: [
      {
        testType: {
          type: String,
          required: true,
        },
        urgency: {
          type: String,
          enum: ['routine', 'urgent', 'emergency'],
          default: 'routine',
        },
        clinicalNotes: String,
      },
    ],
    followupRecommendation: {
      required: {
        type: Boolean,
        default: false,
      },
      intervalDays: {
        type: Number,
        default: 30,
      },
      instructions: String,
    },
    nextAction: {
      type: String,
      required: [true, 'Explicit next clinical action is required'],
      trim: true,
    },
    signedAt: {
      type: Date,
      default: Date.now,
    },
    signatureHash: {
      type: String,
      required: [true, 'Digital signature hash is required'],
    },
  },
  {
    timestamps: true,
    collection: 'consultationOutcomes',
  }
);

export const ConsultationOutcome = mongoose.model('ConsultationOutcome', consultationOutcomeSchema);
export default ConsultationOutcome;
