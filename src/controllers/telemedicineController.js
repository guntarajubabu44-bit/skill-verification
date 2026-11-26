import * as telemedicineService from '../services/telemedicineService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const createSlotHandler = async (req, res, next) => {
  try {
    const slot = await telemedicineService.createSlot({
      specialistId: req.user._id,
      startTime: req.body.startTime,
      endTime: req.body.endTime,
      facilityId: req.user.facilityId,
    });
    return sendSuccess(res, slot, 201);
  } catch (error) {
    next(error);
  }
};

export const listSlotsHandler = async (req, res, next) => {
  try {
    const slots = await telemedicineService.listAvailableSlots({
      specialistId: req.query.specialistId,
      fromDate: req.query.fromDate,
      toDate: req.query.toDate,
    });
    return sendSuccess(res, slots, 200);
  } catch (error) {
    next(error);
  }
};

export const bookSlotHandler = async (req, res, next) => {
  try {
    const appointment = await telemedicineService.bookSlot({
      slotId: req.body.slotId,
      patientId: req.body.patientId,
      screeningId: req.body.screeningId,
      referralId: req.body.referralId,
      type: req.body.type,
      notes: req.body.notes,
      user: req.user,
    });
    return sendSuccess(res, appointment, 201);
  } catch (error) {
    next(error);
  }
};

export const generateVideoTokenHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const tokenInfo = await telemedicineService.generateVideoRoomToken({
      appointmentId: id,
      user: req.user,
    });
    return sendSuccess(res, tokenInfo, 200);
  } catch (error) {
    next(error);
  }
};

export const recordOutcomeHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const outcome = await telemedicineService.recordConsultationOutcome({
      appointmentId: id,
      outcomeData: req.body,
      user: req.user,
    });
    return sendSuccess(res, outcome, 201);
  } catch (error) {
    next(error);
  }
};

export const getAssignedCasesHandler = async (req, res, next) => {
  try {
    const cases = await telemedicineService.getAssignedCases({
      specialistId: req.query.specialistId,
      user: req.user,
    });
    return sendSuccess(res, cases, 200);
  } catch (error) {
    next(error);
  }
};
