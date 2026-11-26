import mongoose from 'mongoose';

const transportSupportSchema = new mongoose.Schema(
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
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: true,
      index: true,
    },
    appointmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      index: true,
    },
    travelDate: {
      type: Date,
      required: true,
      index: true,
    },
    transportMode: {
      type: String,
      enum: [
        'itda_tribal_ambulance',
        '108_ambulance',
        'apsrtc_bus_pass',
        'auto_voucher',
        'tribal_welfare_vehicle',
        'other',
      ],
      required: true,
    },
    status: {
      type: String,
      enum: ['requested', 'arranged', 'provided', 'cancelled', 'patient_declined'],
      default: 'requested',
      index: true,
    },
    pickupLocation: {
      type: String,
      trim: true,
    },
    escortRequired: {
      type: Boolean,
      default: false,
    },
    escortName: {
      type: String,
      trim: true,
    },
    stipendAmountInr: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'transport_supports',
  }
);

transportSupportSchema.index({ patientId: 1, travelDate: 1 });

export const TransportSupport = mongoose.model('TransportSupport', transportSupportSchema);
