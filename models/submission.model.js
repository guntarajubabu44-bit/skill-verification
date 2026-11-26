import mongoose from 'mongoose';

const submissionFileSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
  },
  { _id: true }
);

const revisionSnapshotSchema = new mongoose.Schema(
  {
    attempt: Number,
    repoUrl: String,
    liveUrl: String,
    writeup: String,
    files: [submissionFileSchema],
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    note: String,
  },
  { _id: true }
);

const submissionSchema = new mongoose.Schema(
  {
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Learner reference is required'],
      index: true,
    },
    challenge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: [true, 'Challenge reference is required'],
      index: true,
    },
    attempt: {
      type: Number,
      required: true,
      default: 1,
      min: [1, 'Attempt must be at least 1'],
    },
    repoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    liveUrl: {
      type: String,
      trim: true,
      default: '',
    },
    writeup: {
      type: String,
      trim: true,
      default: '',
    },
    files: {
      type: [submissionFileSchema],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: [
          'draft',
          'pending_payment',
          'paid',
          'under_review',
          'revision_requested',
          'approved',
          'rejected',
        ],
        message: '{VALUE} is not a valid submission status',
      },
      default: 'draft',
      index: true,
    },
    assignedVerifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    revisionHistory: {
      type: [revisionSnapshotSchema],
      default: [],
    },
    submittedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound Unique Index: each learner can have only one document per challenge attempt
submissionSchema.index({ learner: 1, challenge: 1, attempt: 1 }, { unique: true });
submissionSchema.index({ learner: 1, status: 1 });
submissionSchema.index({ challenge: 1, status: 1 });
submissionSchema.index({ assignedVerifier: 1, status: 1 });
submissionSchema.virtual('review', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'submission',
  justOne: true,
});

export const Submission = mongoose.model('Submission', submissionSchema);
export default Submission;
