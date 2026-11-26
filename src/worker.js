import { connectDB, disconnectDB } from '../config/db.js';
import { logger } from '../utils/logger.js';
import { initializeBackgroundWorkers, closeBackgroundWorkers } from '../services/backgroundJobs.service.js';
import { initializeMatchWorker, closeMatchQueue } from '../services/matchQueue.service.js';

let closing = false;
const shutdown = async (signal) => {
  if (closing) return;
  closing = true;
  logger.info('worker.shutdown', { signal });
  try {
    await closeMatchQueue();
    await closeBackgroundWorkers();
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    logger.error('worker.shutdown.failed', { message: error.message });
    process.exit(1);
  }
};
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

try {
  await connectDB();
  initializeMatchWorker();
  await initializeBackgroundWorkers();
  logger.info('worker.ready');
} catch (error) {
  logger.error('worker.start.failed', { message: error.message });
  await disconnectDB();
  process.exit(1);
}
