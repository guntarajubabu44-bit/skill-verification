import { AppError } from './appError.js';

/**
 * Valid state transitions for Review lifecycle
 */
export const REVIEW_TRANSITIONS = {
  assigned: ['accepted', 'declined', 'expired'],
  accepted: ['in_progress', 'completed', 'revision_requested', 'declined', 'escalated'],
  in_progress: ['completed', 'revision_requested', 'escalated', 'declined'],
  revision_requested: [],
  completed: ['escalated'],
  declined: [],
  expired: [],
  escalated: ['completed', 'rejected'],
};

/**
 * Valid state transitions for Submission lifecycle
 */
export const SUBMISSION_TRANSITIONS = {
  draft: ['pending_payment', 'paid'],
  pending_payment: ['paid'],
  paid: ['under_review'],
  under_review: ['revision_requested', 'approved', 'rejected'],
  revision_requested: ['draft', 'under_review', 'paid'],
  approved: [],
  rejected: [],
};

/**
 * Valid state transitions for Verifier Profile onboarding
 */
export const VERIFIER_PROFILE_TRANSITIONS = {
  pending: ['approved', 'rejected'],
  approved: ['suspended'],
  rejected: ['pending'],
  suspended: ['approved'],
};

/**
 * Valid state transitions for Dispute lifecycle
 */
export const DISPUTE_TRANSITIONS = {
  opened: ['under_investigation', 'resolved', 'dismissed'],
  under_investigation: ['resolved', 'dismissed'],
  resolved: [],
  dismissed: [],
};

/**
 * Valid state transitions for Payment lifecycle
 */
export const PAYMENT_TRANSITIONS = {
  created: ['paid', 'failed'],
  paid: ['held', 'refunded'],
  held: ['released', 'refunded'],
  released: [],
  refunded: [],
  failed: ['created'],
};

/**
 * Valid state transitions for Payout lifecycle
 */
export const PAYOUT_TRANSITIONS = {
  pending: ['processing', 'paid', 'failed'],
  processing: ['paid', 'failed'],
  paid: [],
  failed: ['pending'],
};

/**
 * Validates a proposed state transition and throws 409 Conflict if forbidden
 *
 * @param {string} currentStatus - Current state
 * @param {string} nextStatus - Desired next state
 * @param {Object} transitionsMap - Map of valid transitions
 * @param {string} [entityName='Resource'] - Name of entity for error reporting
 * @returns {boolean} true if transition is valid
 * @throws {AppError} 409 Conflict if transition is not permitted
 */
export const validateTransition = (
  currentStatus,
  nextStatus,
  transitionsMap,
  entityName = 'Resource'
) => {
  if (currentStatus === nextStatus) {
    return true; // No-op transition
  }

  const allowedNext = transitionsMap[currentStatus];

  if (!allowedNext || !allowedNext.includes(nextStatus)) {
    throw new AppError(
      `Invalid ${entityName} status transition from '${currentStatus}' to '${nextStatus}'. Allowed transitions from '${currentStatus}': [${(
        allowedNext || []
      ).join(', ')}]`,
      409,
      {
        entity: entityName,
        currentStatus,
        attemptedStatus: nextStatus,
        allowedTransitions: allowedNext || [],
      }
    );
  }

  return true;
};

export default {
  REVIEW_TRANSITIONS,
  SUBMISSION_TRANSITIONS,
  VERIFIER_PROFILE_TRANSITIONS,
  DISPUTE_TRANSITIONS,
  PAYMENT_TRANSITIONS,
  PAYOUT_TRANSITIONS,
  validateTransition,
};
