import { recordAuditEntry } from '../services/auditService.js';

/**
 * Mongoose plugin for automated document versioning and audit trail logging on writes.
 */
export const auditPlugin = (schema, options = {}) => {
  const resourceType = options.resourceType || schema.options.collection || 'Document';

  if (!schema.path('version')) {
    schema.add({
      version: {
        type: Number,
        default: 1,
      },
    });
  }

  // Pre-save hook for auto-versioning
  schema.pre('save', function (next) {
    if (!this.isNew) {
      this.version = (this.version || 1) + 1;
    }
    next();
  });

  // Post-save hook for automated audit entry logging
  schema.post('save', async function (doc) {
    try {
      const isNew = doc.version === 1;
      const auditMeta = doc._auditMeta || {};

      await recordAuditEntry({
        actorId: auditMeta.actorId,
        actorRole: auditMeta.actorRole || 'system',
        action: auditMeta.action || (isNew ? `${resourceType.toUpperCase()}_CREATED` : `${resourceType.toUpperCase()}_UPDATED`),
        resourceType,
        resourceId: doc._id.toString(),
        patientId: doc.patientId || (resourceType === 'Patient' ? doc._id : undefined),
        afterState: doc.toObject ? doc.toObject() : doc,
        version: doc.version || 1,
        ipAddress: auditMeta.ipAddress,
        userAgent: auditMeta.userAgent,
        metadata: auditMeta.metadata || {},
      });
    } catch {
      // Non-blocking for primary writes, errors logged in audit service
    }
  });
};
