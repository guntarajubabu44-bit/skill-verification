import mongoose from 'mongoose';

export const CONSENT_PURPOSES = ['examination', 'imaging', 'teleconsultation', 'data_processing'];

const consentSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: CONSENT_PURPOSES,
      required: true,
    },
    status: {
      type: String,
      enum: ['granted', 'declined', 'withdrawn'],
      default: 'granted',
      required: true,
    },
    language: {
      type: String,
      enum: ['te', 'en'],
      default: 'te',
    },
    version: {
      type: String,
      default: '1.0',
    },
    givenBy: {
      type: String,
      enum: ['patient', 'guardian'],
      default: 'patient',
    },
    guardianName: {
      type: String,
      trim: true,
    },
    capturedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    withdrawnAt: {
      type: Date,
    },
    withdrawalReason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'consents',
  }
);

consentSchema.index({ patientId: 1, purpose: 1, timestamp: -1 });

// Static helper to check active consent
consentSchema.statics.hasActiveConsent = async function (patientId, purpose = 'examination') {
  const latest = await this.findOne({ patientId, purpose }).sort({ timestamp: -1, _id: -1 });
  return Boolean(latest && latest.status === 'granted');
};

export const Consent = mongoose.model('Consent', consentSchema);
