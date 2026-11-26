import mongoose from 'mongoose';

const apiKeySchema = new mongoose.Schema({
  employer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  prefix: { type: String, required: true, trim: true, index: true },
  keyHash: { type: String, required: true, unique: true, select: false },
  scopes: { type: [String], enum: ['search', 'verify'], default: ['search'] },
  rateLimitPerMin: { type: Number, min: 1, max: 600, default: 60 },
  lastUsedAt: { type: Date, default: null },
  usageCount: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['active', 'revoked'], default: 'active', index: true },
  expiresAt: { type: Date, default: null },
}, { timestamps: true });
apiKeySchema.index({ employer: 1, status: 1 });

export const ApiKey = mongoose.model('ApiKey', apiKeySchema);
export default ApiKey;
