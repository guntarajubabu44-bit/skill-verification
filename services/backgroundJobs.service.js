import { Queue, Worker } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';
import { domainEvents, DOMAIN_EVENTS } from '../utils/events.js';
import { sendSmtpEmail } from './email.service.js';

const queueNames = ['email', 'assignment', 'reassignment', 'payout', 'leaderboard-rebuild', 'dead-letter'];
const url = new URL(env.REDIS_URL);
const connection = {
  host: url.hostname, port: Number(url.port || (url.protocol === 'rediss:' ? 6380 : 6379)),
  ...(url.username && url.username !== 'default' ? { username: decodeURIComponent(url.username) } : {}),
  ...(url.password ? { password: decodeURIComponent(url.password) } : {}),
  ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
  ...(url.pathname.length > 1 ? { db: Number(url.pathname.slice(1)) } : {}),
  maxRetriesPerRequest: null,
};
const retryOptions = { attempts: 5, backoff: { type: 'exponential', delay: 1000 }, removeOnComplete: { age: 86400, count: 2000 }, removeOnFail: false };
let queues;
let workers = [];
let listenersInitialized = false;

const getQueue = (name) => {
  if (env.NODE_ENV === 'test') return null;
  queues ||= Object.fromEntries(queueNames.map((queueName) => [queueName, new Queue(queueName, { connection, defaultJobOptions: retryOptions })]));
  return queues[name];
};
export const enqueueEmail = async (message) => getQueue('email')?.add('send', message);
export const enqueueAssignment = async (submissionId, delay = 0) => getQueue('assignment')?.add('assign', { submissionId: String(submissionId) }, { ...retryOptions, delay, jobId: `assignment-${submissionId}-${Date.now()}` });
export const enqueueReassignment = async (submissionId, delay = 24 * 60 * 60 * 1000) => getQueue('reassignment')?.add('timeout', { submissionId: String(submissionId) }, { ...retryOptions, delay, jobId: `reassign-${submissionId}-${Date.now()}` });
export const enqueuePayout = async (reviewId) => getQueue('payout')?.add('release', { reviewId: String(reviewId) }, { ...retryOptions, jobId: `payout-${reviewId}` });
export const enqueueLeaderboardRebuild = async () => getQueue('leaderboard-rebuild')?.add('rebuild', {}, { ...retryOptions, jobId: `leaderboard-${new Date().toISOString().slice(0, 13)}` });

export const registerBackgroundJobListeners = () => {
  if (listenersInitialized || env.NODE_ENV === 'test') return;
  listenersInitialized = true;
  domainEvents.on(DOMAIN_EVENTS.REVIEW_ASSIGNED, ({ reviewId }) => {
    import('../models/review.model.js').then(({ Review }) => Review.findById(reviewId).select('submission'))
      .then((review) => enqueueReassignment(review?.submission || reviewId))
      .catch((error) => logger.error('background.reassignment.enqueue_failed', { message: error.message }));
  });
  domainEvents.on(DOMAIN_EVENTS.VERIFIER_ASSIGNMENT_NEEDED, ({ submissionId }) => enqueueAssignment(submissionId, 5 * 60 * 1000).catch((error) => logger.error('background.assignment.enqueue_failed', { message: error.message })));
  domainEvents.on(DOMAIN_EVENTS.REVIEW_COMPLETED, ({ reviewId }) => enqueuePayout(reviewId).catch((error) => logger.error('background.payout.enqueue_failed', { message: error.message })));
};

const processTask = async (task) => {
  if (task.queueName === 'email') return sendSmtpEmail(task.data);
  if (task.queueName === 'assignment') {
    const [{ Submission }, { Payment }, paymentService] = await Promise.all([
      import('../models/submission.model.js'), import('../models/payment.model.js'), import('./payment.service.js'),
    ]);
    const submission = await Submission.findById(task.data.submissionId);
    if (!submission || submission.assignedVerifier || !['paid', 'under_review'].includes(submission.status)) return null;
    const payment = await Payment.findOne({ submission: submission._id, status: 'held' });
    const assigned = await paymentService.default.assignVerifierToSubmission(submission._id, payment);
    if (!assigned) await enqueueAssignment(submission._id, 5 * 60 * 1000);
    return assigned;
  }
  if (task.queueName === 'reassignment') {
    const [{ Submission }, { Payment }, { Review }, { VerifierProfile }, { domainEvents, DOMAIN_EVENTS }] = await Promise.all([
      import('../models/submission.model.js'), import('../models/payment.model.js'), import('../models/review.model.js'),
      import('../models/verifierProfile.model.js'), import('../utils/events.js'),
    ]);
    const submission = await Submission.findById(task.data.submissionId).populate('challenge');
    if (!submission || submission.status !== 'under_review' || !submission.assignedVerifier) return null;
    const timeoutMs = Number(process.env.REVIEW_ASSIGNMENT_TIMEOUT_MS) || 24 * 60 * 60 * 1000;
    const assignedAt = submission.updatedAt || submission.createdAt;
    if (Date.now() - new Date(assignedAt).getTime() < timeoutMs) return enqueueReassignment(submission._id, timeoutMs - (Date.now() - new Date(assignedAt).getTime()));
    const skillId = submission.challenge?.skill?._id || submission.challenge?.skill;
    const query = { user: { $ne: submission.assignedVerifier }, status: 'approved', isAvailable: true, $expr: { $lt: ['$activeReviews', '$maxActiveReviews'] }, ...(skillId ? { expertise: skillId } : {}) };
    let next = await VerifierProfile.findOne(query).sort({ activeReviews: 1, rating: -1 });
    if (!next && skillId) { delete query.expertise; next = await VerifierProfile.findOne(query).sort({ activeReviews: 1, rating: -1 }); }
    if (!next) return enqueueReassignment(submission._id, 5 * 60 * 1000);
    await VerifierProfile.updateOne({ user: submission.assignedVerifier, activeReviews: { $gt: 0 } }, { $inc: { activeReviews: -1 } });
    next.activeReviews += 1; await next.save();
    submission.assignedVerifier = next.user; await submission.save();
    const review = await Review.findOne({ submission: submission._id, status: { $in: ['assigned', 'accepted', 'in_progress'] } }).sort({ createdAt: -1 });
    if (review) { review.verifier = next.user; await review.save(); }
    await Payment.updateOne({ submission: submission._id, status: 'held' }, { verifier: next.user });
    domainEvents.emit(DOMAIN_EVENTS.REVIEW_ASSIGNED, { reviewId: review?._id || submission._id, verifierId: next.user, learnerId: submission.learner, reassigned: true });
    return next.user;
  }
  if (task.queueName === 'payout') {
    const { default: paymentService } = await import('./payment.service.js');
    return paymentService.releasePayout({ reviewId: task.data.reviewId, actor: null });
  }
  if (task.queueName === 'leaderboard-rebuild') {
    const { rebuildLeaderboards } = await import('./leaderboard.service.js');
    return rebuildLeaderboards();
  }
  if (task.queueName === 'dead-letter') return null;
  throw new Error(`Unknown background task queue ${task.queueName}.`);
};

export const initializeBackgroundWorkers = async () => {
  if (env.NODE_ENV === 'test' || workers.length) return workers;
  registerBackgroundJobListeners();
  const dlq = getQueue('dead-letter');
  for (const name of queueNames.filter((queueName) => queueName !== 'dead-letter')) {
    const worker = new Worker(name, processTask, { connection, concurrency: name === 'email' ? 5 : 2 });
    worker.on('error', (error) => logger.error('background.worker.error', { queue: name, message: error.message }));
    worker.on('failed', async (job, error) => {
      logger.error('background.job.failed', { queue: name, jobId: job?.id, attemptsMade: job?.attemptsMade, message: error.message });
      if (job && job.attemptsMade >= (job.opts.attempts || 1)) {
        await dlq.add('dead-letter', { sourceQueue: name, sourceJobId: job.id, taskName: job.name, data: job.data, error: error.message }, { jobId: `dead-${name}-${job.id}`, attempts: 1 }).catch((dlqError) => logger.error('background.dlq.failed', { message: dlqError.message }));
      }
    });
    workers.push(worker);
  }
  await getQueue('leaderboard-rebuild').add('rebuild', {}, { repeat: { every: 24 * 60 * 60 * 1000 }, jobId: 'daily-leaderboard-rebuild' });
  return workers;
};

export const closeBackgroundWorkers = async () => {
  await Promise.all(workers.map((worker) => worker.close())); workers = [];
  if (queues) await Promise.all(Object.values(queues).map((queue) => queue.close()));
  queues = null;
};

export default { closeBackgroundWorkers, enqueueAssignment, enqueueEmail, enqueueLeaderboardRebuild, enqueuePayout, enqueueReassignment, initializeBackgroundWorkers, registerBackgroundJobListeners };
