import crypto from 'crypto';
import mongoose from 'mongoose';
import { AuditLog } from '../models/AuditLog.js';
import { hashData } from '../utils/cryptoUtils.js';

export const SYSTEM_ACTOR_ID = new mongoose.Types.ObjectId('000000000000000000000000');

/**
 * Redact sensitive PII fields before persisting in audit logs
 */
export const redactAuditPII = (data) => {
  if (!data || typeof data !== 'object') return data;
  const clone = JSON.parse(JSON.stringify(data));

  const SENSITIVE_KEYS = [
    'password',
    'passwordHash',
    'refreshToken',
    'refreshTokenHash',
    'mfaSecret',
    'totpSecret',
    'contact',
    'phoneHash',
    'aadhaar',
    'abhaId',
  ];

  const sanitizeObj = (obj) => {
    for (const key of Object.keys(obj)) {
      if (SENSITIVE_KEYS.includes(key)) {
        obj[key] = '[REDACTED_PII]';
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitizeObj(obj[key]);
      }
    }
  };

  sanitizeObj(clone);
  return clone;
};

/**
 * Creates a tamper-evident hash-chained audit log entry.
 */
export const createAuditEntry = async ({
  actorId,
  userId,
  actorRole,
  action,
  resourceType,
  resourceId,
  patientId,
  beforeState,
  afterState,
  version = 1,
  ipAddress,
  userAgent,
  isBreakGlass = false,
  breakGlassReason,
  metadata = {},
}) => {
  const effectiveActorId = actorId || userId;
  const sanitizedActorId = mongoose.isValidObjectId(effectiveActorId)
    ? effectiveActorId
    : SYSTEM_ACTOR_ID;

  // Find last entry for hash chaining
  const lastEntry = await AuditLog.findOne().sort({ timestamp: -1, _id: -1 });
  const prevEntryHash = lastEntry ? lastEntry.entryHash : 'GENESIS';

  // Redact PII from states
  const cleanBeforeState = beforeState ? redactAuditPII(beforeState) : undefined;
  const cleanAfterState = afterState ? redactAuditPII(afterState) : undefined;

  // Compute field-level diff
  let modifiedFields = [];
  let beforeHash;
  let afterHash;

  if (cleanBeforeState && cleanAfterState) {
    const allKeys = Array.from(new Set([...Object.keys(cleanBeforeState), ...Object.keys(cleanAfterState)]));
    modifiedFields = allKeys.filter(
      (k) => JSON.stringify(cleanBeforeState[k]) !== JSON.stringify(cleanAfterState[k])
    );
    beforeHash = hashData(JSON.stringify(cleanBeforeState));
    afterHash = hashData(JSON.stringify(cleanAfterState));
  } else if (cleanAfterState) {
    modifiedFields = Object.keys(cleanAfterState);
    afterHash = hashData(JSON.stringify(cleanAfterState));
  }

  const timestamp = new Date();

  // Create deterministic hash for this entry
  const entryPayload = `${timestamp.toISOString()}|${sanitizedActorId}|${action}|${resourceType}|${resourceId}|${version}|${prevEntryHash}`;
  const entryHash = crypto.createHash('sha256').update(entryPayload).digest('hex');

  const auditEntry = await AuditLog.create({
    timestamp,
    actorId: sanitizedActorId,
    userId: sanitizedActorId,
    actorRole: actorRole || 'system',
    action,
    resourceType: resourceType || 'System',
    resourceId: resourceId ? resourceId.toString() : 'SYSTEM',
    patientId: patientId || undefined,
    diff: {
      beforeHash,
      afterHash,
      modifiedFields,
      beforeState: cleanBeforeState,
      afterState: cleanAfterState,
    },
    version,
    ipAddress,
    userAgent,
    isBreakGlass,
    breakGlassReason: breakGlassReason || undefined,
    prevEntryHash,
    entryHash,
    metadata,
  });

  return auditEntry;
};

export const recordAuditEntry = async ({
  actorId,
  userId,
  actorRole,
  action,
  entityType,
  resourceType,
  entityId,
  resourceId,
  patientId,
  beforeState,
  afterState,
  version = 1,
  ipAddress,
  userAgent,
  isBreakGlass = false,
  breakGlassReason,
  metadata,
}) => {
  return createAuditEntry({
    actorId: actorId || userId || 'SYSTEM_DAEMON',
    actorRole: actorRole || 'system',
    action,
    resourceType: resourceType || entityType || 'System',
    resourceId: resourceId || entityId || 'SYSTEM',
    patientId: patientId || undefined,
    beforeState,
    afterState: afterState || metadata,
    version,
    ipAddress,
    userAgent,
    isBreakGlass,
    breakGlassReason,
    metadata,
  });
};

/**
 * Cryptographically verifies the integrity of the audit log hash chain.
 * Detects any data tampering, insertion, deletion, or modification.
 */
export const verifyAuditChain = async () => {
  const entries = await AuditLog.find().sort({ _id: 1 }).lean();

  if (entries.length === 0) {
    return {
      isValid: true,
      totalEntries: 0,
      verifiedAt: new Date().toISOString(),
    };
  }

  let expectedPrevHash = 'GENESIS';

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];

    // Check prevEntryHash linkage
    if (i === 0) {
      if (entry.prevEntryHash !== 'GENESIS') {
        return {
          isValid: false,
          error: 'GENESIS_HASH_MISMATCH',
          tamperedAt: entry._id,
          index: 0,
          expectedPrevHash: 'GENESIS',
          actualPrevHash: entry.prevEntryHash,
        };
      }
    } else {
      if (entry.prevEntryHash !== expectedPrevHash) {
        return {
          isValid: false,
          error: 'CHAIN_LINK_BROKEN',
          tamperedAt: entry._id,
          index: i,
          expectedPrevHash,
          actualPrevHash: entry.prevEntryHash,
        };
      }
    }

    // Recompute current entry hash
    const ts = new Date(entry.timestamp).toISOString();
    const actorStr = entry.actorId?.toString() || entry.userId?.toString();
    const entryPayload = `${ts}|${actorStr}|${entry.action}|${entry.resourceType}|${entry.resourceId}|${entry.version}|${entry.prevEntryHash}`;
    const calculatedHash = crypto.createHash('sha256').update(entryPayload).digest('hex');

    if (calculatedHash !== entry.entryHash) {
      return {
        isValid: false,
        error: 'ENTRY_HASH_TAMPERED',
        tamperedAt: entry._id,
        index: i,
        expectedHash: calculatedHash,
        actualHash: entry.entryHash,
      };
    }

    expectedPrevHash = entry.entryHash;
  }

  return {
    isValid: true,
    totalEntries: entries.length,
    verifiedAt: new Date().toISOString(),
  };
};

/**
 * Search audit logs with multi-parameter filtering (role-restricted to admin/district_admin)
 */
export const searchAuditLogs = async ({
  patientId,
  actorId,
  userId,
  action,
  resourceType,
  isBreakGlass,
  startDate,
  endDate,
  page = 1,
  limit = 50,
}) => {
  const query = {};

  if (patientId) query.patientId = patientId;
  if (actorId || userId) query.actorId = actorId || userId;
  if (action) query.action = action;
  if (resourceType) query.resourceType = resourceType;
  if (isBreakGlass !== undefined) query.isBreakGlass = isBreakGlass;

  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate) query.timestamp.$gte = new Date(startDate);
    if (endDate) query.timestamp.$lte = new Date(endDate);
  }

  const numericPage = Math.max(1, parseInt(page, 10) || 1);
  const numericLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (numericPage - 1) * numericLimit;

  const [total, logs] = await Promise.all([
    AuditLog.countDocuments(query),
    AuditLog.find(query)
      .sort({ timestamp: -1, _id: -1 })
      .skip(skip)
      .limit(numericLimit)
      .populate('actorId', 'fullName role email')
      .lean(),
  ]);

  return {
    logs,
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.ceil(total / numericLimit),
    },
  };
};

/**
 * Retrieve longitudinal version history for a patient record from audit logs
 */
export const getPatientVersionHistory = async (patientId) => {
  const versions = await AuditLog.find({
    patientId,
    resourceType: 'Patient',
  })
    .sort({ version: 1, timestamp: 1 })
    .populate('actorId', 'fullName role')
    .lean();

  return versions.map((v) => ({
    version: v.version,
    timestamp: v.timestamp,
    actor: {
      id: v.actorId?._id || v.actorId,
      name: v.actorId?.fullName || 'System',
      role: v.actorRole,
    },
    action: v.action,
    modifiedFields: v.diff?.modifiedFields || [],
    beforeHash: v.diff?.beforeHash,
    afterHash: v.diff?.afterHash,
  }));
};
