import * as referralService from '../services/referralService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const searchFacilitiesHandler = async (req, res, next) => {
  try {
    const facilities = await referralService.searchFacilities(req.query);
    return sendSuccess(res, facilities, 200);
  } catch (error) {
    next(error);
  }
};

export const listSpecialtiesHandler = async (_req, res, next) => {
  try {
    const specialties = await referralService.listSpecialties();
    return sendSuccess(res, specialties, 200);
  } catch (error) {
    next(error);
  }
};

export const transitionReferralHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, note, outcomeId } = req.body;
    const referral = await referralService.transitionReferralStatus({
      referralId: id,
      newStatus: status,
      note,
      outcomeId,
      user: req.user,
    });
    return sendSuccess(res, referral, 200);
  } catch (error) {
    next(error);
  }
};

export const acceptReferralHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const referral = await referralService.acceptReferral({
      referralId: id,
      designatedHospitalId: req.body.designatedHospitalId,
      assignedSpecialistId: req.body.assignedSpecialistId,
      user: req.user,
    });
    return sendSuccess(res, referral, 200);
  } catch (error) {
    next(error);
  }
};

export const recordAttendanceHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const referral = await referralService.recordAttendance({
      referralId: id,
      attendedAt: req.body.attendedAt,
      user: req.user,
    });
    return sendSuccess(res, referral, 200);
  } catch (error) {
    next(error);
  }
};

export const recordMissedVisitHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const referral = await referralService.recordMissedVisit({
      referralId: id,
      reason: req.body.reason,
      user: req.user,
    });
    return sendSuccess(res, referral, 200);
  } catch (error) {
    next(error);
  }
};

export const rescheduleAppointmentHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await referralService.rescheduleAppointment({
      appointmentId: id,
      newSlotId: req.body.newSlotId,
      user: req.user,
    });
    return sendSuccess(res, appointment, 200);
  } catch (error) {
    next(error);
  }
};

export const cancelAppointmentHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await referralService.cancelAppointment({
      appointmentId: id,
      reason: req.body.reason,
      user: req.user,
    });
    return sendSuccess(res, appointment, 200);
  } catch (error) {
    next(error);
  }
};

export const getReferralSlipHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const slip = await referralService.getReferralSlipData(id);
    return sendSuccess(res, slip, 200);
  } catch (error) {
    next(error);
  }
};

export const getReferralSlipPdfHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const pdfBuffer = await referralService.getReferralSlipPdfBuffer(id);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="referral-slip-${id}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    return res.end(pdfBuffer);
  } catch (error) {
    next(error);
  }
};

export const triggerOverdueEscalationsHandler = async (_req, res, next) => {
  try {
    const result = await referralService.checkOverdueEscalations();
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};
