import { randomUUID } from 'node:crypto';
import { logger } from '../utils/logger.js';

export const requestContext = (req, res, next) => {
  const suppliedId = req.get('x-request-id');
  req.id = suppliedId && /^[a-zA-Z0-9._-]{1,100}$/.test(suppliedId) ? suppliedId : randomUUID();
  res.setHeader('X-Request-Id', req.id);
  const started = process.hrtime.bigint();
  res.once('finish', () => logger.info('http.request', {
    requestId: req.id, method: req.method, path: req.path, status: res.statusCode,
    durationMs: Number(process.hrtime.bigint() - started) / 1e6, ip: req.ip,
  }));
  next();
};

export default requestContext;
