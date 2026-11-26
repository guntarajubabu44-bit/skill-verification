import mongoose from 'mongoose';

const rubricItemSchema = new mongoose.Schema(
  {
    criterion: {
      type: String,
      required: [true, 'Rubric criterion name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    weight: {
      type: Number,
      required: [true, 'Rubric weight is required'],
      min: [1, 'Weight must be at least 1'],
      max: [100, 'Weight cannot exceed 100'],
    },
    maxScore: {
      type: Number,
      required: [true, 'Max score is required'],
      min: [1, 'Max score must be at least 1'],
    },
  },
  { _id: true }
);

const challengeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Challenge title is required'],
      trim: true,
      minlength: [3, 'Challenge title must be at least 3 characters long'],
      maxlength: [200, 'Challenge title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Challenge slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Challenge markdown description is required'],
      trim: true,
    },
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Skill',
      required: [true, 'Associated skill reference is required'],
      index: true,
    },
    difficulty: {
      type: String,
      enum: {
        values: ['beginner', 'intermediate', 'advanced'],
        message: '{VALUE} is not a valid difficulty level',
      },
      required: [true, 'Challenge difficulty is required'],
      index: true,
    },
    rubric: {
      type: [rubricItemSchema],
      required: [true, 'At least one rubric item is required'],
      validate: {
        validator: function (items) {
          if (!items || items.length === 0) return false;
          const totalWeight = items.reduce((sum, item) => sum + (Number(item.weight) || 0), 0);
          return Math.abs(totalWeight - 100) < 0.01;
        },
        message: 'Rubric weights must total exactly 100.',
      },
    },
    deliverables: {
      type: [String],
      default: [],
    },
    estimatedHours: {
      type: Number,
      min: [0.1, 'Estimated hours must be greater than 0'],
      default: 2,
    },
    reviewFee: {
      type: Number,
      required: [true, 'Review fee in INR paise is required'],
      min: [0, 'Review fee cannot be negative'],
      default: 0,
    },
    passingScore: {
      type: Number,
      default: 70,
      min: [1, 'Passing score must be at least 1'],
      max: [100, 'Passing score cannot exceed 100'],
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published', 'archived', 'flagged'],
        message: '{VALUE} is not a valid challenge status',
      },
      default: 'draft',
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator user reference is required'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
challengeSchema.index({ title: 'text', description: 'text' });
challengeSchema.index({ skill: 1, difficulty: 1, status: 1 });
challengeSchema.index({ status: 1, createdAt: -1 });

export const Challenge = mongoose.model('Challenge', challengeSchema);
export default Challenge;
