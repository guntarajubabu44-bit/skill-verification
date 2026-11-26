import mongoose from 'mongoose';

const screeningSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: false,
    },
    vhwId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    phcId: {
      type: String,
      required: false,
      trim: true,
    },
    visitDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['draft', 'submitted', 'recapture_requested', 'under_review', 'reviewed'],
      default: 'submitted',
    },
    symptomsSnapshot: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    exposureSnapshot: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    imageIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ImageMeta',
      },
    ],
    priorityHint: {
      type: String,
      enum: ['routine', 'soon', 'urgent'],
      default: 'routine',
    },
    clientRef: {
      type: String,
      sparse: true,
      unique: true,
    },
    clientId: {
      type: String,
      sparse: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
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
    collection: 'screenings',
  }
);

screeningSchema.index({ phcId: 1, status: 1 });
screeningSchema.index({ patientId: 1, visitDate: -1 });

export const Screening = mongoose.model('Screening', screeningSchema);
