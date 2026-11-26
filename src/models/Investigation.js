import mongoose from 'mongoose';

const investigationSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: false,
      index: true,
    },
    referralId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Referral',
      required: false,
      index: true,
    },
    orderedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    facility: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
      index: true,
    },
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Facility',
      required: false,
      index: true,
    },
    type: {
      type: String,
      enum: ['clinical_reexam', 'biopsy', 'histopathology', 'ct', 'mri', 'other'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: [
        'advised',
        'scheduled',
        'performed',
        'sample_collected',
        'report_pending',
        'report_received',
        'clinician_reviewed',
        'next_action',
        'closed',
        'cancelled',
      ],
      default: 'advised',
      index: true,
    },
    clinicalIndication: {
      type: String,
      trim: true,
    },
    anatomicalSite: {
      type: String,
      trim: true,
    },
    stageTimestamps: {
      advisedAt: {
        type: Date,
        default: Date.now,
      },
      scheduledAt: Date,
      performedAt: Date,
      reportPendingAt: Date,
      reportReceivedAt: Date,
      clinicianReviewedAt: Date,
      nextActionAt: Date,
    },
    report: {
      storageKey: String,
      fileKey: String,
      fileName: String,
      fileSizeBytes: Number,
      mime: String,
      sha256: String,
      uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      receivedAt: Date,
      logisticsSummary: String,
      summaryText: String,
      isSimulated: {
        type: Boolean,
        default: false,
      },
    },
    clinicianReview: {
      reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      reviewedAt: Date,
      clinicalFindings: String,
      decision: String,
      nextAction: String,
      signatureHash: String,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: Date,
    nextAction: String,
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
    collection: 'investigations',
  }
);

investigationSchema.index({ status: 1, facility: 1 });
investigationSchema.index({ patientId: 1, type: 1 });

// Compatibility getter/setter for facility <-> facilityId
investigationSchema.pre('save', function (next) {
  if (this.facility && !this.facilityId) {
    this.facilityId = this.facility;
  } else if (this.facilityId && !this.facility) {
    this.facility = this.facilityId;
  }
  next();
});

export const Investigation = mongoose.model('Investigation', investigationSchema);
