import mongoose from 'mongoose';

const consultationRequestSchema = new mongoose.Schema(
  {
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: [true, 'Screening ID is required for consultation request'],
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient ID is required'],
      index: true,
    },
    referralId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      required: false,
      index: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requesting Medical Officer ID is required'],
    },
    specialistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    specialty: {
      type: String,
      trim: true,
      default: 'head_and_neck_oncology',
    },
    priority: {
      type: String,
      enum: ['routine', 'urgent', 'emergency'],
      default: 'routine',
      index: true,
    },
    reason: {
      type: String,
      required: [true, 'Clinical reason for consultation is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'scheduled', 'completed', 'cancelled'],
      default: 'pending',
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
  },
  {
    timestamps: true,
    collection: 'consultationRequests',
  }
);

consultationRequestSchema.index({ specialistId: 1, status: 1 });
consultationRequestSchema.index({ requestedBy: 1, status: 1 });

export const ConsultationRequest = mongoose.model('ConsultationRequest', consultationRequestSchema);
export default ConsultationRequest;
