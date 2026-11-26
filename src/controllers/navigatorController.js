import * as navigatorService from '../services/navigatorService.js';
import * as reminderService from '../services/reminderSchedulerService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const assignNavigatorHandler = async (req, res, next) => {
  try {
    const assignment = await navigatorService.assignNavigator({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, assignment, 201);
  } catch (error) {
    next(error);
  }
};

export const recordContactAttemptHandler = async (req, res, next) => {
  try {
    const attempt = await navigatorService.recordContactAttempt({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, attempt, 201);
  } catch (error) {
    next(error);
  }
};

export const createFollowUpTaskHandler = async (req, res, next) => {
  try {
    const task = await navigatorService.createFollowUpTask({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, task, 201);
  } catch (error) {
    next(error);
  }
};

export const updateFollowUpTaskHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await navigatorService.updateFollowUpTask({
      taskId: id,
      status: req.body.status,
      notes: req.body.notes,
      user: req.user,
    });
    return sendSuccess(res, task, 200);
  } catch (error) {
    next(error);
  }
};

export const requestTransportSupportHandler = async (req, res, next) => {
  try {
    const transport = await navigatorService.requestTransportSupport({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, transport, 201);
  } catch (error) {
    next(error);
  }
};

export const recordMissedReasonHandler = async (req, res, next) => {
  try {
    const reasonDoc = await navigatorService.recordMissedAppointmentReason({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, reasonDoc, 201);
  } catch (error) {
    next(error);
  }
};

export const closeoutPatientHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const patient = await navigatorService.closeoutPatient({
      patientId: id,
      reason: req.body.reason,
      notes: req.body.notes,
      user: req.user,
    });
    return sendSuccess(res, patient, 200);
  } catch (error) {
    next(error);
  }
};

export const getWorklistsHandler = async (_req, res, next) => {
  try {
    const worklists = await navigatorService.getNavigatorWorklists();
    return sendSuccess(res, worklists, 200);
  } catch (error) {
    next(error);
  }
};

export const triggerReminderCycleHandler = async (_req, res, next) => {
  try {
    const result = await reminderService.runReminderAndEscalationEngine();
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};
