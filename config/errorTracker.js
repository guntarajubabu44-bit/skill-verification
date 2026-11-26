import { env } from './env.js';

export const captureError = (error, context = {}) => {
  if (!env.ERROR_TRACKER_URL) return;
  fetch(env.ERROR_TRACKER_URL, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ timestamp: new Date().toISOString(), message: error.message, name: error.name, requestId: context.requestId, path: context.path, method: context.method }),
    signal: AbortSignal.timeout(2000),
  }).catch(() => {});
};
export default captureError;
