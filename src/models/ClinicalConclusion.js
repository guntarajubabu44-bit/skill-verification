import mongoose from 'mongoose';

const clinicalConclusionSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    referralId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      required: false,
      index: true,
    },
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: false,
      index: true,
    },
    investigationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Investigation',
      required: false,
      index: true,
    },
    pathologyReportRef: {
      type: String,
      trim: true,
      required: false,
    },
    category: {
      type: String,
      enum: [
        'screen_positive_abnormality',
        'clinical_suspicion',
        'precancer',
        'pathology_confirmed_malignancy',
      ],
      required: true,
      index: true,
    },
    anatomicalSite: {
      type: String,
      trim: true,
      required: true,
    },
    clinicalFindings: {
      type: String,
      required: true,
      trim: true,
    },
    icdCode: {
      type: String,
      trim: true,
    },
    staging: {
      t: { type: String, trim: true },
      n: { type: String, trim: true },
      m: { type: String, trim: true },
      stageGroup: { type: String, trim: true },
    },
    provisionalRecommendation: {
      type: String,
      trim: true,
    },
    signedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    signedByRole: {
      type: String,
      enum: ['mo', 'specialist'],
      required: true,
    },
    signedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    signatureHash: {
      type: String,
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    version: {
      type: Number,
      default: 1,
    },
  },
  {
    timestamps: true,
    collection: 'clinical_conclusions',
  }
);

clinicalConclusionSchema.index({ patientId: 1, category: 1 });
clinicalConclusionSchema.index({ signedBy: 1, signedAt: -1 });

export const ClinicalConclusion = mongoose.model('ClinicalConclusion', clinicalConclusionSchema);
