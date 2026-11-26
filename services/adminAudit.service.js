import { AuditLog } from '../models/auditLog.model.js';

export const withAdminAudit = async (req, { action, entityType, entityId, meta = {} }, mutation) => {
  const log = await AuditLog.create({
    actor: req.user._id, action, entityType, entityId,
    meta: { ...meta, outcome: 'pending' },
    ip: req.ip || req.headers?.['x-forwarded-for'] || 'unknown',
    userAgent: req.headers?.['user-agent'] || 'unknown',
  });
  try {
    const result = await mutation();
    await AuditLog.updateOne({ _id: log._id }, { $set: { meta: { ...meta, outcome: 'success' } } });
    return result;
  } catch (error) {
    await AuditLog.updateOne({ _id: log._id }, { $set: { meta: { ...meta, outcome: 'failed', error: error.message } } }).catch(() => {});
    throw error;
  }
};
export default withAdminAudit;
