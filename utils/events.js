import { EventEmitter } from 'node:events';
import { logger } from './logger.js';

class DomainEventEmitter extends EventEmitter {}

export const domainEvents = new DomainEventEmitter();

export const DOMAIN_EVENTS = {
  REVIEW_ASSIGNED: 'review:assigned',
  REVIEW_ACCEPTED: 'review:accepted',
  REVIEW_DECLINED: 'review:declined',
  REVIEW_EXPIRED: 'review:expired',
  REVIEW_COMPLETED: 'review:completed',
  REVIEW_REVISION_REQUESTED: 'review:revision_requested',
  REVIEW_RATED: 'review:rated',
  DISPUTE_OPENED: 'dispute:opened',
  VERIFIER_APPLIED: 'verifier:applied',
  VERIFIER_APPROVED: 'verifier:approved',
  CREDENTIAL_ISSUED: 'credential:issued',
  CREDENTIAL_REVOKED: 'credential:revoked',
  BADGE_AWARDED: 'badge:awarded',
  STREAK_UPDATED: 'streak:updated',
  VERIFIER_ASSIGNMENT_NEEDED: 'verifier:assignment_needed',
};

// Default listeners for domain notifications (Phase 6 stub)
domainEvents.on(DOMAIN_EVENTS.REVIEW_ASSIGNED, ({ reviewId, verifierId, learnerId }) => {
  logger.info(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.REVIEW_ASSIGNED}] Notification dispatched -> Review: ${reviewId}, Verifier: ${verifierId}, Learner: ${learnerId}`
  );
});

domainEvents.on(DOMAIN_EVENTS.REVIEW_ACCEPTED, ({ reviewId, verifierId, learnerId }) => {
  logger.info(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.REVIEW_ACCEPTED}] Notification dispatched -> Review: ${reviewId}, Verifier: ${verifierId}, Learner: ${learnerId}`
  );
});

domainEvents.on(DOMAIN_EVENTS.REVIEW_DECLINED, ({ reviewId, verifierId }) => {
  logger.info(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.REVIEW_DECLINED}] Notification dispatched -> Review: ${reviewId}, Verifier: ${verifierId}`
  );
});

domainEvents.on(DOMAIN_EVENTS.REVIEW_EXPIRED, ({ reviewId, verifierId }) => {
  logger.warn(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.REVIEW_EXPIRED}] Review assignment expired -> Review: ${reviewId}, Verifier: ${verifierId}`
  );
});

domainEvents.on(DOMAIN_EVENTS.REVIEW_COMPLETED, ({ reviewId, decision, learnerId }) => {
  logger.info(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.REVIEW_COMPLETED}] Review ${reviewId} completed with decision '${decision}' for Learner: ${learnerId}`
  );
});

domainEvents.on(DOMAIN_EVENTS.REVIEW_REVISION_REQUESTED, ({ reviewId, learnerId }) => {
  logger.info(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.REVIEW_REVISION_REQUESTED}] Revision requested for Learner: ${learnerId} on Review: ${reviewId}`
  );
});

domainEvents.on(DOMAIN_EVENTS.DISPUTE_OPENED, ({ disputeId, reviewId, learnerId }) => {
  logger.warn(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.DISPUTE_OPENED}] Dispute opened by Learner: ${learnerId} on Review: ${reviewId} (Dispute: ${disputeId})`
  );
});

domainEvents.on(DOMAIN_EVENTS.CREDENTIAL_ISSUED, ({ credentialId, learnerId, score }) => {
  logger.info(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.CREDENTIAL_ISSUED}] Credential ${credentialId} issued for Learner: ${learnerId} with score ${score}`
  );
});

domainEvents.on(DOMAIN_EVENTS.CREDENTIAL_REVOKED, ({ credentialId, learnerId, reason }) => {
  logger.warn(
    `[DOMAIN_EVENT: ${DOMAIN_EVENTS.CREDENTIAL_REVOKED}] Credential ${credentialId} revoked for Learner: ${learnerId}. Reason: ${reason}`
  );
});

export default domainEvents;
