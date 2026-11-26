import { Queue, Worker } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { domainEvents, DOMAIN_EVENTS } from '../utils/events.js';
import { matchJob, updateLearnerMatches } from './match.service.js';

const queueName = 'job-matching';
const connectionOptions = () => {
  const url = new URL(env.REDIS_URL);
  return {
    host: url.hostname, port: Number(url.port || (url.protocol === 'rediss:' ? 6380 : 6379)),
    ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
    ...(url.username && url.username !== 'default' ? { username: decodeURIComponent(url.username) } : {}),
    ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
    ...(url.pathname.length > 1 ? { db: Number(url.pathname.slice(1)) } : {}),
    maxRetriesPerRequest: null,
  };
};
let queue;
let eventListenerInitialized = false;
export const getMatchQueue = () => { if (process.env.NODE_ENV === 'test') return null; if (!queue) queue = new Queue(queueName, { connection: connectionOptions(), defaultJobOptions: { attempts: 5, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: { age: 86400, count: 2000 }, removeOnFail: false } }); return queue; };
export const enqueueLearnerMatch = async (learnerId) => getMatchQueue()?.add('learner', { learnerId: String(learnerId) }, { jobId: `learner-${learnerId}-${Date.now()}` });
export const enqueueJobMatch = async (jobId) => getMatchQueue()?.add('job', { jobId: String(jobId) }, { jobId: `job-${jobId}-${Date.now()}` });

let worker;
export const registerMatchQueueListeners = () => {
  if (eventListenerInitialized || process.env.NODE_ENV === 'test') return;
  eventListenerInitialized = true;
  domainEvents.on(DOMAIN_EVENTS.CREDENTIAL_ISSUED, ({ learnerId }) => setTimeout(() => enqueueLearnerMatch(learnerId).catch((error) => logger.error(`[MATCH_QUEUE] Enqueue failed: ${error.message}`)), 250).unref());
};
export const initializeMatchWorker = () => {
  if (worker) return worker;
  registerMatchQueueListeners();
  worker = new Worker(queueName, async (task) => {
    if (task.name === 'learner') return updateLearnerMatches(task.data.learnerId);
    if (task.name === 'job') return matchJob(task.data.jobId);
    return null;
  }, { connection: connectionOptions(), concurrency: 4 });
  worker.on('error', (error) => logger.error(`[MATCH_QUEUE] Worker connection error: ${error.message}`));
  worker.on('failed', (task, error) => logger.error(`[MATCH_QUEUE] ${task?.name} failed: ${error.message}`));
  return worker;
};

export const closeMatchQueue = async () => {
  if (worker) await worker.close();
  if (queue) await queue.close();
  worker = null; queue = null;
};
export default { closeMatchQueue, enqueueJobMatch, enqueueLearnerMatch, getMatchQueue, initializeMatchWorker };
