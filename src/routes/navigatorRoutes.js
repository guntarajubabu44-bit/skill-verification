import { Router } from 'express';
import * as navigatorController from '../controllers/navigatorController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import {
  assignNavigatorSchema,
  contactAttemptSchema,
  createFollowUpTaskSchema,
  updateFollowUpTaskSchema,
  requestTransportSupportSchema,
  recordMissedReasonSchema,
  closeoutPatientSchema,
} from '../validators/navigatorValidators.js';

const router = Router();

router.use(requireAuth);

// 1. Assign Navigator
router.post(
  '/assign',
  requireRole('admin', 'district_admin', 'mo'),
  validate(assignNavigatorSchema),
  navigatorController.assignNavigatorHandler
);

// 2. Contact Attempts
router.post(
  '/contact-attempts',
  requireRole('navigator', 'vhw', 'admin'),
  validate(contactAttemptSchema),
  navigatorController.recordContactAttemptHandler
);

// 3. Follow-up Tasks
router.post(
  '/tasks',
  requireRole('navigator', 'mo', 'admin'),
  validate(createFollowUpTaskSchema),
  navigatorController.createFollowUpTaskHandler
);

router.patch(
  '/tasks/:id',
  requireRole('navigator', 'mo', 'admin'),
  validate(updateFollowUpTaskSchema),
  navigatorController.updateFollowUpTaskHandler
);

// 4. Tribal Transport Support
router.post(
  '/transport',
  requireRole('navigator', 'mo', 'admin'),
  validate(requestTransportSupportSchema),
  navigatorController.requestTransportSupportHandler
);

// 5. Missed Appointment Reasons (Coded + Free text)
router.post(
  '/missed-reasons',
  requireRole('navigator', 'mo', 'specialist', 'admin'),
  validate(recordMissedReasonSchema),
  navigatorController.recordMissedReasonHandler
);

// 6. Patient Closeout Guard (Pathway completed or documented exit reason)
router.post(
  '/patients/:id/closeout',
  requireRole('mo', 'specialist', 'admin'),
  validate(closeoutPatientSchema),
  navigatorController.closeoutPatientHandler
);

// 7. Navigator Worklists (Pending assessments, investigations, treatment linkages, overdue)
router.get(
  '/worklists',
  requireRole('navigator', 'mo', 'district_admin', 'admin'),
  navigatorController.getWorklistsHandler
);

// 8. Reminder Scheduler Engine & Escalation Ladder
router.post(
  '/reminders/run',
  requireRole('admin', 'district_admin', 'navigator'),
  navigatorController.triggerReminderCycleHandler
);

export default router;
