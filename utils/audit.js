import { AuditLog } from '../models/auditLog.model.js';
import { logger } from './logger.js';

/**
 * Persist an audit log entry
 * Supports calling as:
 * - logAudit(req | actorId, action, entityType, entityId, meta)
 * - logAudit({ req, actorId, action, entityType, entityId, meta, ip, userAgent })
 *
 * @param {Object|string|import('mongoose').Types.ObjectId} actorOrReqOrOptions
 * @param {string} [action]
 * @param {string} [entityType='User']
 * @param {any} [entityId=null]
 * @param {Object} [meta={}]
 * @returns {Promise<AuditLog|null>}
 */
export const logAudit = async (
  actorOrReqOrOptions,
  action,
  entityType = 'User',
  entityId = null,
  meta = {}
) => {
  try {
    let actor = null;
    let act = action;
    let type = entityType;
    let id = entityId;
    let metadata = meta;
    let ip = 'unknown';
    let userAgent = 'unknown';

    // Check if options object was passed as first argument
    if (
      typeof actorOrReqOrOptions === 'object' &&
      actorOrReqOrOptions !== null &&
      !actorOrReqOrOptions._id &&
      !actorOrReqOrOptions.headers &&
      actorOrReqOrOptions.action
    ) {
      const opts = actorOrReqOrOptions;
      act = opts.action;
      type = opts.entityType || 'User';
      id = opts.entityId || null;
      metadata = opts.meta || {};
      ip = opts.ip || 'unknown';
      userAgent = opts.userAgent || 'unknown';

      if (opts.req) {
        actor = opts.req.user?._id || opts.req.user?.id || opts.actorId || null;
        ip = opts.req.ip || opts.req.headers?.['x-forwarded-for'] || ip;
        userAgent = opts.req.headers?.['user-agent'] || userAgent;
      } else {
        actor = opts.actorId || null;
      }
    } else if (actorOrReqOrOptions) {
      // First argument is either an Express `req` or an actor ID / user document
      const isReq = Boolean(actorOrReqOrOptions.headers || actorOrReqOrOptions.method);
      if (isReq) {
        const req = actorOrReqOrOptions;
        actor = req.user?._id || req.user?.id || null;
        ip = req.ip || req.headers?.['x-forwarded-for'] || 'unknown';
        userAgent = req.headers?.['user-agent'] || 'unknown';
      } else if (actorOrReqOrOptions._id) {
        actor = actorOrReqOrOptions._id;
      } else {
        actor = actorOrReqOrOptions;
      }
    }

    const log = await AuditLog.create({
      actor,
      action: act,
      entityType: type,
      entityId: id,
      meta: metadata,
      ip: typeof ip === 'string' ? ip : 'unknown',
      userAgent: typeof userAgent === 'string' ? userAgent : 'unknown',
    });

    return log;
  } catch (error) {
    logger.error('Failed to write AuditLog entry:', error.message);
    return null;
  }
};

export default logAudit;
