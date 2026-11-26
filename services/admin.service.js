import mongoose from 'mongoose';
import { User } from '../models/user.model.js';
import { VerifierProfile } from '../models/verifierProfile.model.js';
import { Challenge } from '../models/challenge.model.js';
import { Payment } from '../models/payment.model.js';
import { Credential } from '../models/credential.model.js';
import { Dispute } from '../models/dispute.model.js';
import { Review } from '../models/review.model.js';
import { AuditLog } from '../models/auditLog.model.js';
import { withAdminAudit } from './adminAudit.service.js';
import { AppError } from '../utils/appError.js';

const pagination = (query = {}) => ({
  page: Math.max(1, Number.parseInt(query.page, 10) || 1),
  limit: Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 20)),
});
const list = async (model, filter, query, populate = []) => {
  const { page, limit } = pagination(query);
  let find = model
    .find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);
  for (const item of populate) find = find.populate(item);
  const [items, total] = await Promise.all([find, model.countDocuments(filter)]);
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
};
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listUsers = (query) => {
  const filter = {};
  if (query.role) filter.role = query.role;
  if (query.isActive !== undefined) filter.isActive = query.isActive === 'true';
  if (query.q)
    filter.$or = [
      { name: new RegExp(escapeRegex(query.q), 'i') },
      { email: new RegExp(escapeRegex(query.q), 'i') },
    ];
  return list(User, filter, query);
};
export const updateUser = async (req, id, changes) =>
  withAdminAudit(
    req,
    { action: 'ADMIN_USER_UPDATE', entityType: 'User', entityId: id, meta: { changes } },
    async () => {
      const user = await User.findById(id);
      if (!user) throw new AppError('User not found.', 404);
      Object.assign(user, changes);
      return user.save();
    }
  );
export const approveVerifier = async (req, id) =>
  withAdminAudit(
    req,
    { action: 'ADMIN_VERIFIER_APPROVE', entityType: 'VerifierProfile', entityId: id },
    async () => {
      const profile = await VerifierProfile.findOne({
        $or: [{ _id: mongoose.Types.ObjectId.isValid(id) ? id : null }, { user: id }],
      });
      if (!profile) throw new AppError('Verifier profile not found.', 404);
      profile.status = 'approved';
      profile.approvedBy = req.user._id;
      profile.approvedAt = new Date();
      profile.isAvailable = true;
      await profile.save();
      await User.updateOne({ _id: profile.user }, { $set: { role: 'verifier' } });
      return profile;
    }
  );
export const moderateChallenge = async (req, id, { status, note }) =>
  withAdminAudit(
    req,
    {
      action: 'ADMIN_CHALLENGE_MODERATE',
      entityType: 'Challenge',
      entityId: id,
      meta: { status, note },
    },
    async () => {
      const challenge = await Challenge.findById(id);
      if (!challenge) throw new AppError('Challenge not found.', 404);
      challenge.status = status;
      return challenge.save();
    }
  );
export const resolveDisputeWithAudit = async (req, id, data, resolver) =>
  withAdminAudit(
    req,
    {
      action: 'ADMIN_DISPUTE_RESOLVE',
      entityType: 'Dispute',
      entityId: id,
      meta: { resolutionAction: data.action, note: data.note },
    },
    resolver
  );
export const listPayments = (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.learner) filter.learner = query.learner;
  return list(Payment, filter, query, [
    { path: 'learner', select: 'name email' },
    { path: 'verifier', select: 'name email' },
    { path: 'submission', select: 'attempt status' },
    { path: 'challenge', select: 'title slug' },
  ]);
};
export const listCredentials = (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.learner) filter.learner = query.learner;
  return list(Credential, filter, query, [
    { path: 'learner', select: 'name email' },
    { path: 'skill', select: 'name slug' },
    { path: 'challenge', select: 'title slug' },
  ]);
};
export const listAuditLogs = (query) => {
  const filter = {};
  if (query.action) filter.action = query.action;
  if (query.entityType) filter.entityType = query.entityType;
  if (query.actor) filter.actor = query.actor;
  return list(AuditLog, filter, query, [{ path: 'actor', select: 'name email role' }]);
};
export const listDisputes = (query) => {
  const filter = {};
  if (query.status) filter.status = query.status;
  return list(Dispute, filter, query, [
    { path: 'raisedBy', select: 'name email' },
    { path: 'against', select: 'name email' },
    { path: 'review', select: 'decision status completedAt' },
  ]);
};

let analyticsCache = null;
let analyticsCacheExpiry = 0;
export const getAnalytics = async ({ forceRefresh = false } = {}) => {
  if (!forceRefresh && analyticsCache && analyticsCacheExpiry > Date.now()) return analyticsCache;
  const [
    usersByRole,
    credentialsByStatus,
    paymentsByStatus,
    reviewsByDecision,
    disputesByStatus,
    challengesByStatus,
    dailyUsers,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
    Credential.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 }, amountPaise: { $sum: '$amountPaise' } } },
    ]),
    Review.aggregate([{ $group: { _id: '$decision', count: { $sum: 1 } } }]),
    Dispute.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Challenge.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.aggregate([
      { $match: { createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);
  analyticsCache = {
    usersByRole,
    credentialsByStatus,
    paymentsByStatus,
    reviewsByDecision,
    disputesByStatus,
    challengesByStatus,
    dailyUsers,
    generatedAt: new Date(),
  };
  analyticsCacheExpiry = Date.now() + 30000;
  return analyticsCache;
};

export default {
  approveVerifier,
  getAnalytics,
  listAuditLogs,
  listCredentials,
  listDisputes,
  listPayments,
  listUsers,
  moderateChallenge,
  resolveDisputeWithAudit,
  updateUser,
};
