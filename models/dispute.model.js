import mongoose from 'mongoose';

const evidenceSchema = new mongoose.Schema({
  type: { type: String, default: 'file', trim: true },
  url: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  notes: { type: String, default: '', trim: true },
}, { _id: true });
const timelineSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true, trim: true },
  note: { type: String, default: '' },
  at: { type: Date, default: Date.now },
}, { _id: true });
const resolutionSchema = new mongoose.Schema({
  action: { type: String, enum: ['uphold_review', 'reassign_verifier', 'override_approve', 'refund', 'dismiss'], required: true },
  note: { type: String, required: true, trim: true },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  resolvedAt: { type: Date, required: true },
}, { _id: false });

const disputeSchema = new mongoose.Schema({
  submission: { type: mongoose.Schema.Types.ObjectId, ref: 'Submission', required: true, index: true },
  review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review', required: true },
  raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  against: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reason: { type: String, required: true, trim: true, maxlength: 3000 },
  category: { type: String, enum: ['unfair_rejection', 'verifier_misconduct', 'payment', 'technical', 'other'], required: true },
  evidence: { type: [evidenceSchema], default: [] },
  status: { type: String, enum: ['open', 'under_investigation', 'resolved', 'dismissed'], default: 'open', index: true },
  resolution: { type: resolutionSchema, default: null },
  timeline: { type: [timelineSchema], default: [] },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
disputeSchema.index({ review: 1 }, { unique: true, partialFilterExpression: { isActive: true } });
disputeSchema.index({ status: 1, createdAt: -1 });

export const Dispute = mongoose.model('Dispute', disputeSchema);
export default Dispute;
