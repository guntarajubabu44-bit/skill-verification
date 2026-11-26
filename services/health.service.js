import mongoose from 'mongoose';
import Redis from 'ioredis';
import { env } from '../config/env.js';

export const checkReadiness = async () => {
  const mongo = mongoose.connection.readyState === 1;
  let redisConnected;
  const client = new Redis(env.REDIS_URL, { lazyConnect: true, connectTimeout: 1000, commandTimeout: 1000, maxRetriesPerRequest: 1, retryStrategy: () => null, enableOfflineQueue: false });
  client.on('error', () => {});
  try {
    await client.connect();
    redisConnected = (await client.ping()) === 'PONG';
  } catch {
    redisConnected = false;
  } finally {
    client.disconnect();
  }
  return { ready: mongo && redisConnected, dependencies: { mongo: mongo ? 'connected' : 'disconnected', redis: redisConnected ? 'connected' : 'disconnected' }, timestamp: new Date().toISOString() };
};
export default { checkReadiness };
