import mongoose from 'mongoose';

const referralSchema = new mongoose.Schema(
  {
    referralCode: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: false,
    },
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: false,
    },
    reviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClinicalReview',
      required: false,
    },
    fromFacilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
    },
    toFacilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
    },
    designatedHospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
    },
    assignedSpecialist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: false,
    },
    outcomeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ConsultationOutcome',
      required: false,
    },
    specialty: {
      type: String,
      trim: true,
      default: 'oncology',
    },
    priority: {
      type: String,
      enum: ['routine', 'urgent', 'emergency'],
      default: 'routine',
    },
    reasonText: {
      type: String,
      trim: true,
    },
    reason: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['created', 'accepted', 'appointment_booked', 'attended', 'assessed', 'missed', 'cancelled'],
      default: 'created',
    },
    isEscalated: {
      type: Boolean,
      default: false,
      index: true,
    },
    escalatedAt: {
      type: Date,
    },
    escalationLevel: {
      type: Number,
      default: 0,
    },
    rescheduleCount: {
      type: Number,
      default: 0,
    },
    statusHistory: [
      {
        status: String,
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        at: {
          type: Date,
          default: Date.now,
        },
        note: String,
      },
    ],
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
    collection: 'referrals',
  }
);

referralSchema.index({ toFacilityId: 1, status: 1 });
referralSchema.index({ patientId: 1 });

export const Referral = mongoose.model('Referral', referralSchema);
