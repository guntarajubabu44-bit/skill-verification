import mongoose from 'mongoose';

const requiredSkillSchema = new mongoose.Schema({
  skill: { type: mongoose.Schema.Types.ObjectId, ref: 'Skill', required: true },
  minLevel: { type: String, enum: ['proficient', 'advanced', 'expert'], default: 'proficient' },
  weight: { type: Number, min: 0, max: 100, default: 1 },
  mandatory: { type: Boolean, default: false },
}, { _id: false });

const jobSchema = new mongoose.Schema({
  employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  company: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 12000 },
  requiredSkills: { type: [requiredSkillSchema], validate: (skills) => skills.length > 0 },
  location: { type: String, trim: true, default: '' },
  remote: { type: Boolean, default: false },
  type: { type: String, enum: ['full-time', 'part-time', 'contract', 'internship', 'temporary'], default: 'full-time' },
  salaryRange: { min: { type: Number, min: 0, default: null }, max: { type: Number, min: 0, default: null }, currency: { type: String, default: 'USD', uppercase: true } },
  status: { type: String, enum: ['draft', 'open', 'closed'], default: 'draft', index: true },
}, { timestamps: true });
jobSchema.index({ title: 'text', description: 'text' });
jobSchema.index({ employer: 1, status: 1, updatedAt: -1 });

export const Job = mongoose.model('Job', jobSchema);
export default Job;
