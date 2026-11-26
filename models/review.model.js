import mongoose from 'mongoose';

const rubricScoreSchema = new mongoose.Schema(
  {
    criterion: {
      type: String,
      required: true,
      trim: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    maxScore: {
      type: Number,
      required: true,
      min: 1,
    },
    comments: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const reviewEvidenceSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      default: 'file',
    },
    url: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
  },
  { _id: true }
);

const reviewSchema = new mongoose.Schema(
  {
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: [true, 'Submission reference is required'],
      index: true,
    },
    challenge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: [true, 'Challenge reference is required'],
      index: true,
    },
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Learner reference is required'],
      index: true,
    },
    verifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Verifier reference is required'],
      index: true,
    },
    decision: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected', 'revision_requested'],
        message: '{VALUE} is not a valid review decision',
      },
      default: 'pending',
    },
    score: {
      type: Number,
      required: [true, 'Review score is required'],
      min: [0, 'Score cannot be negative'],
      max: [100, 'Score cannot exceed 100'],
    },
    rubricScores: {
      type: [rubricScoreSchema],
      default: [],
    },
    evidence: {
      type: [reviewEvidenceSchema],
      default: [],
    },
    feedback: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: [
          'assigned',
          'accepted',
          'in_progress',
          'completed',
          'revision_requested',
          'declined',
          'expired',
          'escalated',
        ],
        message: '{VALUE} is not a valid review status',
      },
      default: 'assigned',
      index: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ submission: 1, verifier: 1 });
reviewSchema.index({ learner: 1, status: 1 });

export const Review = mongoose.model('Review', reviewSchema);
export default Review;
