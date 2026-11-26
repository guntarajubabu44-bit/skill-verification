import mongoose from 'mongoose';

const clinicalReviewSchema = new mongoose.Schema(
  {
    screeningId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screening',
      required: false,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: false,
      index: true,
    },
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      index: true,
    },
    reviewerRole: {
      type: String,
      default: 'mo',
    },
    reviewerPhcId: {
      type: String,
      required: false,
      index: true,
    },
    action: {
      type: String,
      enum: ['agree', 'disagree', 'defer', 'request_recapture', 'request_info'],
      required: false,
    },
    aiStance: {
      aiResultId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AIResult',
      },
      stance: {
        type: String,
        enum: ['agree', 'disagree', 'defer'],
      },
      rationale: {
        type: String,
        trim: true,
      },
    },
    clinicalFindings: {
      type: mongoose.Schema.Types.Mixed,
      required: false,
    },
    decision: {
      type: String,
      enum: [
        'routine_monitoring',
        'routine_followup',
        'refer_to_specialist',
        'specialist_review',
        'urgent_referral',
        'recapture_required',
        'biopsy_recommended',
        'lifestyle_counseling',
        'request_info',
      ],
      required: false,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['draft', 'signed', 'superseded'],
      default: 'signed',
      index: true,
    },
    isSigned: {
      type: Boolean,
      default: true,
    },
    signedAt: {
      type: Date,
      default: Date.now,
    },
    signatureHash: {
      type: String,
      trim: true,
      required: false,
    },
    version: {
      type: Number,
      default: 1,
    },
    parentReviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ClinicalReview',
      default: null,
    },
    isLatestVersion: {
      type: Boolean,
      default: true,
    },
    isAmended: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'doctorReviews',
  }
);

clinicalReviewSchema.index({ screeningId: 1, version: -1 });
clinicalReviewSchema.index({ reviewerId: 1, status: 1 });
clinicalReviewSchema.index({ reviewerPhcId: 1, status: 1 });

// IMMUTABILITY ENFORCEMENT FOR SIGNED CLINICAL REVIEWS
// Signed clinical notes cannot be updated in-place. Any change requires an amendment creating a new version.
clinicalReviewSchema.pre('save', function (next) {
  if (!this.isNew && this.isModified(['clinicalFindings', 'decision', 'action', 'signatureHash'])) {
    return next(
      new Error('Signed clinical reviews are legally immutable. Create an amendment to update clinical findings or decisions.')
    );
  }
  next();
});

const blockDirectSignedUpdate = async function (next) {
  const update = this.getUpdate() || {};
  const updateFields = {
    ...update,
    ...(update.$set || {}),
  };

  const restrictedFields = ['clinicalFindings', 'decision', 'action', 'signatureHash', 'signedAt'];
  const hasRestrictedField = restrictedFields.some((f) => f in updateFields);

  if (hasRestrictedField) {
    const docToUpdate = await this.model.findOne(this.getQuery());
    if (docToUpdate && docToUpdate.status === 'signed') {
      return next(
        new Error('Signed clinical reviews are legally immutable. Create an amendment to update clinical findings or decisions.')
      );
    }
  }
  next();
};

clinicalReviewSchema.pre('updateOne', blockDirectSignedUpdate);
clinicalReviewSchema.pre('updateMany', blockDirectSignedUpdate);
clinicalReviewSchema.pre('findOneAndUpdate', blockDirectSignedUpdate);

export const ClinicalReview = mongoose.model('ClinicalReview', clinicalReviewSchema);
export default ClinicalReview;
