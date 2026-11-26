import mongoose from 'mongoose';

const payoutSchema = new mongoose.Schema(
  {
    verifier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Verifier reference is required'],
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      required: [true, 'Payment reference is required'],
      index: true,
    },
    amountPaise: {
      type: Number,
      required: [true, 'Payout amount in paise is required'],
      min: [1, 'Payout amount must be greater than zero'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'processing', 'paid', 'failed'],
        message: '{VALUE} is not a valid payout status',
      },
      default: 'pending',
      index: true,
    },
    method: {
      type: String,
      default: 'bank_transfer',
      trim: true,
    },
    reference: {
      type: String,
      default: null,
      trim: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

payoutSchema.index({ verifier: 1, status: 1 });

export const Payout = mongoose.model('Payout', payoutSchema);
export default Payout;
