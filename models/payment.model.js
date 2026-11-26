import mongoose from 'mongoose';

const paymentTimelineSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
    note: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: true }
);

const paymentBreakdownSchema = new mongoose.Schema(
  {
    fee: {
      type: Number,
      required: true,
    },
    platformCut: {
      type: Number,
      required: true,
    },
    verifierPay: {
      type: Number,
      required: true,
    },
    gst: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    learner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Learner reference is required'],
      index: true,
    },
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
    amountPaise: {
      type: Number,
      required: [true, 'Amount in paise is required'],
      min: [1, 'Amount must be greater than zero paise'],
    },
    platformFeePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    verifierSharePaise: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    status: {
      type: String,
      enum: {
        values: ['created', 'paid', 'held', 'released', 'refunded', 'failed'],
        message: '{VALUE} is not a valid payment status',
      },
      default: 'created',
      index: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      index: true,
    },
    razorpaySignature: {
      type: String,
      trim: true,
    },
    refundId: {
      type: String,
      trim: true,
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      default: null,
      index: true,
    },
    verifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    breakdown: {
      type: paymentBreakdownSchema,
      required: true,
    },
    timeline: {
      type: [paymentTimelineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ learner: 1, status: 1 });
paymentSchema.index({ submission: 1, status: 1 });
paymentSchema.index({ verifier: 1, status: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
export default Payment;
