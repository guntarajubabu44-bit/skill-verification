import mongoose from 'mongoose';

const proofDocSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      default: '',
    },
    name: {
      type: String,
      required: true,
    },
  },
  { _id: true }
);

const verifierProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
      index: true,
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    jobTitle: {
      type: String,
      trim: true,
      default: '',
    },
    expertise: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Skill',
        index: true,
      },
    ],
    yearsExperience: {
      type: Number,
      min: [0, 'Years of experience cannot be negative'],
      default: 0,
    },
    linkedinUrl: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      default: '',
    },
    proofDocs: {
      type: [proofDocSchema],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'approved', 'rejected', 'suspended'],
        message: '{VALUE} is not a valid verifier status',
      },
      default: 'pending',
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    maxActiveReviews: {
      type: Number,
      default: 5,
      min: [1, 'Max active reviews must be at least 1'],
    },
    activeReviews: {
      type: Number,
      default: 0,
      min: [0, 'Active reviews counter cannot be negative'],
      index: true,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    reviewsCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },
    reviewRate: {
      type: Number,
      min: 0,
      default: null,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
verifierProfileSchema.index({ status: 1, isAvailable: 1, activeReviews: 1 });
verifierProfileSchema.index({ expertise: 1, status: 1 });

export const VerifierProfile = mongoose.model('VerifierProfile', verifierProfileSchema);
export default VerifierProfile;
