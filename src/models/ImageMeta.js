import mongoose from 'mongoose';
import { imageQualityConfig } from '../config/imageQuality.js';

const imageMetaSchema = new mongoose.Schema(
  {
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    siteTag: {
      type: String,
      enum: imageQualityConfig.SITE_TAGS,
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
      unique: true,
    },
    fileMime: {
      type: String,
      required: true,
    },
    fileSizeBytes: {
      type: Number,
      required: true,
    },
    sha256: {
      type: String,
      required: true,
      index: true,
    },
    annotationJson: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    qualityAssessment: {
      blurScore: Number,
      isBlurry: Boolean,
      meanLuminance: Number,
      isDark: Boolean,
      glareRatio: Number,
      hasGlare: Boolean,
      verdict: {
        type: String,
        enum: ['pass', 'warn', 'fail'],
        default: 'pass',
      },
      warnings: [String],
    },
    isEncrypted: {
      type: Boolean,
      default: true,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['accepted', 'rejected', 'replaced'],
      default: 'accepted',
    },
  },
  {
    timestamps: true,
    collection: 'images',
  }
);

imageMetaSchema.index({ screeningId: 1, siteTag: 1 });

export const ImageMeta = mongoose.model('ImageMeta', imageMetaSchema);
