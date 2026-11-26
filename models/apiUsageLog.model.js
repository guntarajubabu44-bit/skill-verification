import mongoose from 'mongoose';

const apiUsageLogSchema = new mongoose.Schema({
  apiKey: { type: mongoose.Schema.Types.ObjectId, ref: 'ApiKey', required: true, index: true },
  endpoint: { type: String, required: true },
  status: { type: Number, required: true },
  responseTimeMs: { type: Number, required: true },
  ip: { type: String, default: '' },
  credentialId: { type: String, default: null },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });
apiUsageLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });
apiUsageLogSchema.index({ apiKey: 1, createdAt: -1 });

export const ApiUsageLog = mongoose.model('ApiUsageLog', apiUsageLogSchema);
export default ApiUsageLog;
