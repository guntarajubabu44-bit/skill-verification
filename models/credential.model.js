import mongoose from 'mongoose';

const evidenceItemSchema = new mongoose.Schema(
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

const credentialSchema = new mongoose.Schema(
  {
    credentialId: {
      type: String,
      required: [true, 'Credential ID is required'],
      unique: true,
      index: true,
      trim: true,
    },
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Learner reference is required'],
      index: true,
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: [true, 'Skill reference is required'],
      index: true,
    },
    challenge: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Challenge',
      required: [true, 'Challenge reference is required'],
      index: true,
    },
    submission: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Submission',
      required: [true, 'Submission reference is required'],
      index: true,
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      required: [true, 'Review reference is required'],
      unique: true,
      index: true,
    },
    verifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Verifier reference is required'],
      index: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'Credential payload object is required'],
    },
    canonicalPayload: {
      type: String,
      required: [true, 'Canonical payload string is required'],
    },
    hash: {
      type: String,
      required: [true, 'Cryptographic hash is required'],
      index: true,
    },
    signature: {
      type: String,
      required: [true, 'Digital signature is required'],
    },
    signingKeyId: {
      type: String,
      default: 'ed25519-v1',
    },
    evidence: {
      type: [evidenceItemSchema],
      default: [],
    },
    score: {
      type: Number,
      required: [true, 'Credential score is required'],
      min: [0, 'Score cannot be negative'],
      max: [100, 'Score cannot exceed 100'],
    },
    level: {
      type: String,
      enum: ['proficient', 'advanced', 'expert'],
      default: 'proficient',
    },
    status: {
      type: String,
      enum: {
        values: ['active', 'revoked'],
        message: '{VALUE} is not a valid credential status',
      },
      default: 'active',
      index: true,
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    revokedReason: {
      type: String,
      default: null,
    },
    anchorTxHash: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
credentialSchema.index({ learner: 1, status: 1 });
credentialSchema.index({ skill: 1, status: 1 });

export const Credential = mongoose.model('Credential', credentialSchema);
export default Credential;
