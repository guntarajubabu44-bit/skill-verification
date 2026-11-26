import Redis from 'ioredis';
import { env } from './env.js';

const incrementScript = `local count = redis.call('INCR', KEYS[1]); if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); end; return {count, redis.call('PTTL', KEYS[1])}`;
const stores = [];
export class RedisWindowStore {
  constructor(prefix) {
    this.prefix = prefix;
    this.windowMs = 60000;
    this.client = new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, enableOfflineQueue: false });
    this.client.on('error', () => {});
    stores.push(this);
  }
  init(options) { this.windowMs = options.windowMs; }
  async increment(key) {
    if (this.client.status === 'wait' || this.client.status === 'end') await this.client.connect();
    const [totalHits, ttl] = await this.client.eval(incrementScript, 1, `${this.prefix}:${key}`, this.windowMs);
    return { totalHits: Number(totalHits), resetTime: new Date(Date.now() + Math.max(0, Number(ttl))) };
  }
  async decrement(key) { await this.client.decr(`${this.prefix}:${key}`); }
  async resetKey(key) { await this.client.del(`${this.prefix}:${key}`); }
  async shutdown() { if (this.client.status === 'wait' || this.client.status === 'end') return this.client.disconnect(); await this.client.quit().catch(() => this.client.disconnect()); }
}
export const closeRateLimitStores = async () => Promise.all(stores.map((store) => store.shutdown()));
export default RedisWindowStore;
