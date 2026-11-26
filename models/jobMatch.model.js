import mongoose from 'mongoose';

const matchBreakdownSchema = new mongoose.Schema({
  skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
  matched: { type: Boolean, default: false },
  level: { type: String, default: null },
  contribution: { type: Number, default: 0 },
}, { _id: false });
const jobMatchSchema = new mongoose.Schema({
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
  learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  score: { type: Number, min: 0, max: 100, required: true },
  breakdown: { type: [matchBreakdownSchema], default: [] },
  status: { type: String, enum: ['suggested', 'shortlisted', 'applied', 'rejected', 'hired'], default: 'suggested' },
  learnerOptIn: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
}, { timestamps: true });
jobMatchSchema.index({ job: 1, learner: 1 }, { unique: true });
jobMatchSchema.index({ job: 1, score: -1, updatedAt: 1 });
jobMatchSchema.index({ learner: 1, status: 1 });

export const JobMatch = mongoose.model('JobMatch', jobMatchSchema);
export default JobMatch;
