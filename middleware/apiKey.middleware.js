import Redis from 'ioredis';
import apiKeyService from '../services/apiKey.service.js';
import { ApiKey } from '../models/apiKey.model.js';
import { ApiUsageLog } from '../models/apiUsageLog.model.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { catchAsync } from '../utils/catchAsync.js';

let redis;
const getRedis = () => {
  if (!redis) redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null, enableOfflineQueue: false });
  return redis;
};

export const requireApiKey = (scope) => catchAsync(async (req, res, next) => {
  const raw = req.get('x-api-key');
  if (!raw || raw.length > 256) throw new AppError('A valid x-api-key header is required.', 401);
  const key = await ApiKey.findOne({ keyHash: apiKeyService.hashApiKey(raw) }).select('+keyHash');
  if (!key || key.status !== 'active' || (key.expiresAt && key.expiresAt <= new Date())) throw new AppError('API key is invalid, revoked, or expired.', 401);
  if (!key.scopes.includes(scope)) throw new AppError(`API key requires the '${scope}' scope.`, 403);

  const redisClient = getRedis();
  try {
    if (redisClient.status === 'wait') await redisClient.connect();
    const window = Math.floor(Date.now() / 60000);
    const redisKey = `api-rate:${key._id}:${window}`;
    const count = await redisClient.incr(redisKey);
    if (count === 1) await redisClient.expire(redisKey, 120);
    if (count > key.rateLimitPerMin) throw new AppError('API key rate limit exceeded.', 429);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('API rate limiter is temporarily unavailable.', 503);
  }

  req.apiKey = key;
  req.apiKeyScope = scope;
  const startedAt = Date.now();
  res.once('finish', () => {
    const credentialId = req.params?.credentialId || null;
    Promise.all([
      ApiKey.updateOne({ _id: key._id }, { $inc: { usageCount: 1 }, $set: { lastUsedAt: new Date() } }),
      ApiUsageLog.create({ apiKey: key._id, endpoint: req.originalUrl.split('?')[0], status: res.statusCode, responseTimeMs: Date.now() - startedAt, ip: req.ip, credentialId }),
    ]).catch(() => {});
  });
  next();
});

export default requireApiKey;
