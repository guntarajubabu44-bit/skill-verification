import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    appointmentCode: {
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
    referralId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      required: false,
    },
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: false,
      index: true,
    },
    slotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Slot',
      required: false,
      index: true,
    },
    specialistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
    },
    participantIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    type: {
      type: String,
      enum: ['video', 'teleconsultation', 'physical'],
      default: 'video',
    },
    videoRoom: {
      roomName: String,
      domain: String,
      recordingEnabled: {
        type: Boolean,
        default: false,
      },
    },
    status: {
      type: String,
      enum: ['requested', 'scheduled', 'confirmed', 'attended', 'completed', 'missed', 'cancelled'],
      default: 'scheduled',
    },
    scheduledStart: {
      type: Date,
      default: Date.now,
    },
    scheduledEnd: {
      type: Date,
    },
    attendance: {
      outcome: {
        type: String,
        enum: ['attended', 'completed', 'missed', 'cancelled_by_patient', 'cancelled_by_facility'],
      },
      recordedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      at: Date,
      missedReason: String,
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
    collection: 'appointments',
  }
);

appointmentSchema.index({ status: 1, scheduledStart: 1 });
appointmentSchema.index({ patientId: 1, scheduledStart: -1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema);
