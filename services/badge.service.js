import { BadgeDefinition } from '../models/badgeDefinition.model.js';
import { UserBadge } from '../models/userBadge.model.js';
import { Credential } from '../models/credential.model.js';
import { Challenge } from '../models/challenge.model.js';
import { User } from '../models/user.model.js';
import { Notification } from '../models/notification.model.js';
import { domainEvents, DOMAIN_EVENTS } from '../utils/events.js';
import { logger } from '../utils/logger.js';

export const awardBadge = async (userId, key, meta = {}) => {
  const badge = await BadgeDefinition.findOne({ key, isActive: true });
  if (!badge) return null;
  try {
    const awarded = await UserBadge.create({ user: userId, badge: badge._id, meta });
    await Notification.create({ user: userId, type: 'badge_awarded', title: `Badge earned: ${badge.name}`, message: badge.description, link: '/badges', meta: { badgeKey: badge.key } });
    domainEvents.emit(DOMAIN_EVENTS.BADGE_AWARDED, { userId, badge: badge.toObject(), awardedAt: awarded.awardedAt });
    return awarded;
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }
};

export const evaluateBadges = async (userId) => {
  const credentials = await Credential.find({ learner: userId, status: 'active' }).select('skill challenge issuedAt');
  if (!credentials.length) return [];
  const awarded = [];
  if (credentials.length >= 1) awarded.push(await awardBadge(userId, 'first-credential', { credentialsCount: credentials.length }));
  if (credentials.length >= 5) awarded.push(await awardBadge(userId, 'five-credentials', { credentialsCount: credentials.length }));
  const challenges = await Challenge.find({ _id: { $in: credentials.map((credential) => credential.challenge) } }).select('difficulty');
  const advancedIds = new Set(challenges.filter((challenge) => challenge.difficulty === 'advanced').map((challenge) => String(challenge._id)));
  const perSkill = new Map();
  for (const credential of credentials) if (advancedIds.has(String(credential.challenge))) perSkill.set(String(credential.skill), (perSkill.get(String(credential.skill)) || 0) + 1);
  for (const [skillId, count] of perSkill) if (count >= 3) awarded.push(await awardBadge(userId, 'skill-master', { skillId, credentialsCount: count }));
  const user = await User.findById(userId).select('createdAt');
  const earliest = credentials.reduce((date, item) => !date || item.issuedAt < date ? item.issuedAt : date, null);
  if (user && earliest && earliest - user.createdAt <= 30 * 86400000) awarded.push(await awardBadge(userId, 'fast-learner', { daysToFirstCredential: Math.ceil((earliest - user.createdAt) / 86400000) }));
  return awarded.filter(Boolean);
};

let initialized = false;
export const initializeBadgeListeners = () => {
  if (initialized) return;
  initialized = true;
  const onCredentialEvent = ({ learnerId }) => evaluateBadges(learnerId).catch((error) => logger.error(`[BADGES] Evaluation failed: ${error.message}`));
  domainEvents.on(DOMAIN_EVENTS.CREDENTIAL_ISSUED, (event) => setTimeout(() => onCredentialEvent(event), 250).unref());
  domainEvents.on(DOMAIN_EVENTS.REVIEW_COMPLETED, onCredentialEvent);
  domainEvents.on(DOMAIN_EVENTS.STREAK_UPDATED, onCredentialEvent);
};

export const listBadges = () => BadgeDefinition.find({ isActive: true }).sort({ tier: 1, name: 1 });
export const getUserBadges = (userId) => UserBadge.find({ user: userId }).sort({ awardedAt: -1 }).populate('badge');
export default { awardBadge, evaluateBadges, getUserBadges, initializeBadgeListeners, listBadges };
