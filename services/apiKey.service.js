import { createHash, randomBytes } from 'node:crypto';
import { ApiKey } from '../models/apiKey.model.js';
import { ApiUsageLog } from '../models/apiUsageLog.model.js';
import { AppError } from '../utils/appError.js';

export const hashApiKey = (key) => createHash('sha256').update(key).digest('hex');
export const createApiKey = async (employer, { name, scopes = ['search'], rateLimitPerMin = 60, expiresAt = null }) => {
  const rawKey = randomBytes(32).toString('base64url');
  const record = await ApiKey.create({ employer, name, prefix: rawKey.slice(0, 8), keyHash: hashApiKey(rawKey), scopes, rateLimitPerMin, expiresAt });
  return { apiKey: record, key: rawKey };
};
export const revokeApiKey = async (employer, id) => {
  const key = await ApiKey.findOneAndUpdate({ _id: id, employer, status: 'active' }, { status: 'revoked' }, { new: true });
  if (!key) throw new AppError('API key not found.', 404);
  return key;
};
export const getUsage = async (employer, { apiKey, page = 1, limit = 50 } = {}) => {
  const filter = {};
  if (apiKey) {
    const ownedKey = await ApiKey.exists({ _id: apiKey, employer });
    if (!ownedKey) throw new AppError('API key not found.', 404);
    filter.apiKey = apiKey;
  } else {
    filter.apiKey = { $in: await ApiKey.distinct('_id', { employer }) };
  }
  const [logs, total] = await Promise.all([
    ApiUsageLog.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('apiKey', 'name prefix'),
    ApiUsageLog.countDocuments(filter),
  ]);
  return { logs, total, page, limit };
};
export default { createApiKey, getUsage, hashApiKey, revokeApiKey };
