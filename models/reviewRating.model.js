import mongoose from 'mongoose';

const reviewRatingSchema = new mongoose.Schema(
  {
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      required: true,
      unique: true,
      index: true,
    },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    verifier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { timestamps: true }
);

reviewRatingSchema.index({ review: 1, learner: 1 }, { unique: true });
export const ReviewRating = mongoose.model('ReviewRating', reviewRatingSchema);
export default ReviewRating;
