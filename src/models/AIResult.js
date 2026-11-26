import mongoose from 'mongoose';

const MANDATORY_DISCLAIMER =
  'NOT FOR CLINICAL USE. This AI assessment is purely advisory for preliminary triage and does not confirm, rule out, or stage oral cancer. Clinical diagnosis requires evaluation by a qualified Medical Officer and histopathological biopsy.';

const aiResultSchema = new mongoose.Schema(
  {
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: [true, 'Screening ID is required for AI inference results'],
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      index: true,
    },
    imageIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ImageMeta',
      },
    ],
    modelName: {
      type: String,
      required: [true, 'Model name is required'],
      trim: true,
    },
    modelVersion: {
      type: String,
      required: [true, 'Model version is required'],
      trim: true,
    },
    provider: {
      type: String,
      enum: ['demo', 'gemini'],
      required: [true, 'Inference provider is required'],
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    state: {
      type: String,
      enum: [
        'IMAGE_INSUFFICIENT',
        'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
      ],
      required: [true, 'Inference outcome state is required'],
    },
    structuredFindings: {
      lesionObserved: { type: Boolean, default: false },
      mucosalSites: [{ type: String }],
      morphology: [{ type: String }],
      qualityGatePassed: { type: Boolean, default: true },
      qualityNotes: { type: String, default: '' },
      bannedPhrasesDetected: [{ type: String }],
      summaryNotes: { type: String, default: '' },
    },
    confidence: {
      type: Number,
      default: null,
    },
    localization: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    disclaimer: {
      type: String,
      default: MANDATORY_DISCLAIMER,
      immutable: true,
    },
    permittedUse: {
      type: String,
      default: 'PRELIMINARY_TRIAGE_ONLY',
      immutable: true,
    },
    provenance: {
      inputHash: { type: String, default: '' },
      inferenceLatencyMs: { type: Number, default: 0 },
      qualityGateThresholds: { type: mongoose.Schema.Types.Mixed },
      environment: { type: String, default: process.env.NODE_ENV || 'development' },
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Append-only: no updatedAt
    collection: 'ai_results',
  }
);

// IMMUTABILITY & APPEND-ONLY ENFORCEMENT HOOKS
// Block any attempt to update or delete historical AI inference records
const throwImmutableError = () => {
  throw new Error('AIResult collection is append-only. Updates and deletions are strictly prohibited for medical audit safety.');
};

aiResultSchema.pre('updateOne', function () {
  throwImmutableError();
});

aiResultSchema.pre('updateMany', function () {
  throwImmutableError();
});

aiResultSchema.pre('findOneAndUpdate', function () {
  throwImmutableError();
});

aiResultSchema.pre('replaceOne', function () {
  throwImmutableError();
});

aiResultSchema.pre('deleteOne', function () {
  throwImmutableError();
});

aiResultSchema.pre('deleteMany', function () {
  throwImmutableError();
});

aiResultSchema.pre('findOneAndDelete', function () {
  throwImmutableError();
});

aiResultSchema.pre('save', function (next) {
  if (!this.isNew) {
    return next(new Error('AIResult collection is append-only. Updates to existing records are prohibited.'));
  }
  // Enforce mandatory disclaimer
  this.disclaimer = MANDATORY_DISCLAIMER;
  this.permittedUse = 'PRELIMINARY_TRIAGE_ONLY';

  // Ensure localization is strictly null unless it contains legitimate numeric coordinates
  if (this.localization) {
    const loc = this.localization;
    const hasValidCoords =
      loc.boxes &&
      Array.isArray(loc.boxes) &&
      loc.boxes.length > 0 &&
      loc.boxes.every(
        (b) =>
          typeof b.ymin === 'number' &&
          typeof b.xmin === 'number' &&
          typeof b.ymax === 'number' &&
          typeof b.xmax === 'number'
      );
    if (!hasValidCoords) {
      this.localization = null;
    }
  }
  next();
});

export const AIResult = mongoose.model('AIResult', aiResultSchema);
export default AIResult;
