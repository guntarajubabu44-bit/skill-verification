import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    actorRole: {
      type: String,
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    resourceType: {
      type: String,
      required: true,
      index: true,
    },
    resourceId: {
      type: String,
      required: true,
      index: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      index: true,
    },
    diff: {
      beforeHash: String,
      afterHash: String,
      modifiedFields: [String],
      beforeState: mongoose.Schema.Types.Mixed,
      afterState: mongoose.Schema.Types.Mixed,
    },
    version: {
      type: Number,
      default: 1,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
    isBreakGlass: {
      type: Boolean,
      default: false,
      index: true,
    },
    breakGlassReason: {
      type: String,
      trim: true,
    },
    prevEntryHash: {
      type: String,
      default: 'GENESIS',
    },
    entryHash: {
      type: String,
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: false,
    collection: 'auditLogs',
  }
);

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ patientId: 1, timestamp: -1 });
auditLogSchema.index({ actorId: 1, timestamp: -1 });

// Ensure userId and actorId are kept synchronized
auditLogSchema.pre('save', function (next) {
  if (this.actorId && !this.userId) {
    this.userId = this.actorId;
  } else if (this.userId && !this.actorId) {
    this.actorId = this.userId;
  }
  next();
});

// Append-only guarantee: Reject all update operations
const rejectModification = function (next) {
  const err = new Error('Audit logs are append-only and cannot be modified or deleted.');
  err.name = 'AuditLogImmutabilityError';
  err.statusCode = 403;
  next(err);
};

auditLogSchema.pre('updateOne', rejectModification);
auditLogSchema.pre('updateMany', rejectModification);
auditLogSchema.pre('findOneAndUpdate', rejectModification);
auditLogSchema.pre('replaceOne', rejectModification);
auditLogSchema.pre('findOneAndReplace', rejectModification);
auditLogSchema.pre('deleteOne', rejectModification);
auditLogSchema.pre('deleteMany', rejectModification);
auditLogSchema.pre('findOneAndDelete', rejectModification);
auditLogSchema.pre('remove', rejectModification);

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
