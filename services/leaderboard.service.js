import Redis from 'ioredis';
import { Credential } from '../models/credential.model.js';
import { Challenge } from '../models/challenge.model.js';
import { LeaderboardEntry } from '../models/leaderboardEntry.model.js';
import { User } from '../models/user.model.js';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

const basePoints = { beginner: 10, intermediate: 20, advanced: 35 };
let redis;
let io;
let lastEmit = 0;
const redisClient = () => {
  if (!redis) {
    redis = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null, enableOfflineQueue: false });
    redis.on('error', (error) => logger.warn(`[LEADERBOARD] Redis unavailable: ${error.message}`));
  }
  return redis;
};
export const setLeaderboardSocket = (socketServer) => { io = socketServer; };

const calculate = async (userId, skillId = null) => {
  const filter = { learner: userId, status: 'active' };
  if (skillId) filter.skill = skillId;
  const credentials = await Credential.find(filter).select('score skill challenge');
  if (!credentials.length) return { points: 0, credentialsCount: 0 };
  const challenges = await Challenge.find({ _id: { $in: credentials.map((c) => c.challenge) } }).select('difficulty');
  const difficultyById = new Map(challenges.map((c) => [String(c._id), c.difficulty]));
  const points = credentials.reduce((sum, credential) => {
    const base = basePoints[difficultyById.get(String(credential.challenge))] || basePoints.beginner;
    return sum + Math.round(base * (Number(credential.score || 0) / 100) * 100) / 100;
  }, 0);
  return { points, credentialsCount: credentials.length };
};

const setRedisScore = async (key, userId, points) => {
  try {
    const client = redisClient();
    if (client.status === 'wait') await client.connect();
    if (points > 0) await client.zadd(key, points, String(userId));
    else await client.zrem(key, String(userId));
  } catch (error) { logger.warn(`[LEADERBOARD] Redis update skipped: ${error.message}`); }
};

export const refreshUserLeaderboard = async (userId, skillId = null) => {
  const total = await calculate(userId);
  const user = await User.findById(userId).select('name avatarUrl');
  if (!user) return;
  await LeaderboardEntry.findOneAndUpdate({ user: userId, skill: null }, { ...total, updatedAt: new Date() }, { upsert: true, new: true, setDefaultsOnInsert: true });
  await setRedisScore('lb:global', userId, total.points);
  if (skillId) {
    const skillTotal = await calculate(userId, skillId);
    await LeaderboardEntry.findOneAndUpdate({ user: userId, skill: skillId }, { ...skillTotal, updatedAt: new Date() }, { upsert: true, new: true, setDefaultsOnInsert: true });
    await setRedisScore(`lb:skill:${skillId}`, userId, skillTotal.points);
  } else {
    const skills = await Credential.distinct('skill', { learner: userId });
    for (const id of skills) {
      const skillTotal = await calculate(userId, id);
      await LeaderboardEntry.findOneAndUpdate({ user: userId, skill: id }, { ...skillTotal, updatedAt: new Date() }, { upsert: true, new: true, setDefaultsOnInsert: true });
      await setRedisScore(`lb:skill:${id}`, userId, skillTotal.points);
    }
  }
  if (io && Date.now() - lastEmit > 3000) {
    lastEmit = Date.now();
    io.emit('leaderboard:update', { userId: String(userId), points: total.points, credentialsCount: total.credentialsCount, updatedAt: new Date().toISOString() });
  }
};

export const getLeaderboard = async ({ skillId = null, page = 1, limit = 20 } = {}) => {
  const filter = skillId ? { skill: skillId } : { skill: null };
  const [entries, total] = await Promise.all([
    LeaderboardEntry.find(filter).sort({ points: -1, updatedAt: 1 }).skip((page - 1) * limit).limit(limit).populate('user', 'name avatarUrl').populate('skill', 'name slug'),
    LeaderboardEntry.countDocuments(filter),
  ]);
  return { entries: entries.map((entry, index) => ({ rank: (page - 1) * limit + index + 1, user: entry.user, skill: entry.skill, points: entry.points, credentialsCount: entry.credentialsCount, updatedAt: entry.updatedAt })), total, page, limit, totalPages: Math.ceil(total / limit) };
};

export const rebuildLeaderboards = async () => {
  await LeaderboardEntry.deleteMany({});
  try {
    const client = redisClient();
    if (client.status === 'wait') await client.connect();
    await client.del('lb:global');
    let cursor = '0';
    do {
      const [next, keys] = await client.scan(cursor, 'MATCH', 'lb:skill:*', 'COUNT', 100);
      cursor = next;
      if (keys.length) await client.del(...keys);
    } while (cursor !== '0');
  } catch (error) { logger.warn(`[LEADERBOARD] Redis rebuild cleanup skipped: ${error.message}`); }
  const users = await Credential.distinct('learner');
  for (const userId of users) await refreshUserLeaderboard(userId);
  return users.length;
};

export default { getLeaderboard, rebuildLeaderboards, refreshUserLeaderboard, setLeaderboardSocket };
