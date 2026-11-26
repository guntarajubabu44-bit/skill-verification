import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { Slot } from '../models/Slot.js';
import { Appointment } from '../models/Appointment.js';
import { ConsultationRequest } from '../models/ConsultationRequest.js';
import { ConsultationOutcome } from '../models/ConsultationOutcome.js';
import { Patient } from '../models/Patient.js';
import { Screening } from '../models/Screening.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEntry } from './auditService.js';
import { env } from '../config/env.js';

const getUserId = (user) => user?._id || user?.userId || user?.id;

/**
 * Create specialist availability slot with overlap and past-date validation
 */
export const createSlot = async ({ specialistId, startTime, endTime, facilityId }) => {
  const start = new Date(startTime);
  const end = new Date(endTime);
  const now = new Date();

  // 1. Past slot validation
  if (start <= now) {
    throw ApiError.badRequest(
      'PAST_SLOT_INVALID',
      'Cannot create availability slots in the past.',
      'గతంలో స్లాట్‌లను సృష్టించడం సాధ్యం కాదు.'
    );
  }

  // 2. Duration validation
  if (end <= start) {
    throw ApiError.badRequest(
      'INVALID_SLOT_DURATION',
      'Slot end time must be after start time.',
      'ముగింపు సమయం ప్రారంభ సమయం తర్వాత ఉండాలి.'
    );
  }

  // 3. Overlap check for this specialist
  const overlapping = await Slot.findOne({
    specialistId,
    status: { $ne: 'cancelled' },
    isDeleted: false,
    startTime: { $lt: end },
    endTime: { $gt: start },
  });

  if (overlapping) {
    throw ApiError.conflict(
      'OVERLAPPING_SLOT',
      'This slot overlaps with an existing availability slot for this specialist.',
      'ఈ స్లాట్ ఇప్పటికే ఉన్న స్లాట్‌తో అతివ్యాప్తి చెందుతోంది.'
    );
  }

  return Slot.create({
    specialistId,
    facilityId,
    startTime: start,
    endTime: end,
    status: 'available',
  });
};

/**
 * List available slots for a specialist or date range
 */
export const listAvailableSlots = async ({ specialistId, fromDate, toDate }) => {
  const query = {
    status: 'available',
    isDeleted: false,
  };

  if (specialistId) {
    query.specialistId = specialistId;
  }

  if (fromDate || toDate) {
    query.startTime = {};
    if (fromDate) query.startTime.$gte = new Date(fromDate);
    if (toDate) query.startTime.$lte = new Date(toDate);
  } else {
    // Default to future slots from current time
    query.startTime = { $gte: new Date() };
  }

  return Slot.find(query).sort({ startTime: 1 }).populate('specialistId', 'fullName email role');
};

/**
 * Atomic Slot Booking to eliminate double-booking race conditions
 */
export const bookSlot = async ({ slotId, patientId, screeningId, referralId, type = 'video', notes, user }) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
  }

  let screening = null;
  if (screeningId) {
    screening = await Screening.findById(screeningId);
  }

  // ATOMIC GRAB: Update status from 'available' to 'booked' atomically
  const slot = await Slot.findOneAndUpdate(
    { _id: slotId, status: 'available', isDeleted: false },
    { $set: { status: 'booked' } },
    { new: true }
  );

  if (!slot) {
    throw ApiError.conflict(
      'SLOT_ALREADY_BOOKED',
      'The selected slot has already been booked or is no longer available.',
      'ఎంచుకున్న స్లాట్ ఇప్పటికే బుక్ చేయబడింది లేదా అందుబాటులో లేదు.'
    );
  }

  // Generate unique appointment code
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const appointmentCode = `APT-${Date.now().toString().slice(-4)}-${randomSuffix}`;

  // Unique video room name
  const roomName = `ad-tele-${crypto.randomUUID().slice(0, 10)}`;

  // Assemble authorized participant IDs
  const participantIds = [
    slot.specialistId,
    patient.registeredBy,
    screening?.vhwId,
    getUserId(user),
  ].filter(Boolean);

  const appointment = await Appointment.create({
    appointmentCode,
    patientId: patient._id,
    screeningId: screening?._id,
    referralId,
    slotId: slot._id,
    specialistId: slot.specialistId,
    facilityId: slot.facilityId,
    participantIds: Array.from(new Set(participantIds.map((id) => id.toString()))),
    type: type === 'physical' ? 'physical' : 'video',
    status: 'scheduled',
    scheduledStart: slot.startTime,
    scheduledEnd: slot.endTime,
    videoRoom: {
      roomName,
      domain: 'meet.jit.si',
      recordingEnabled: false, // Non-negotiable: Recording disabled by default
    },
  });

  // Link appointment ID back to the slot
  slot.appointmentId = appointment._id;
  await slot.save();

  // Audit log
  await recordAuditEntry({
    entityType: 'Appointment',
    entityId: appointment._id,
    action: 'APPOINTMENT_BOOKED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: patient._id,
    metadata: {
      appointmentCode,
      slotId: slot._id,
      type: appointment.type,
      specialistId: slot.specialistId,
    },
  });

  return appointment;
};

/**
 * Short-lived video room token generation with participant authorization and 30-min window check
 */
export const generateVideoRoomToken = async ({ appointmentId, user }) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw ApiError.notFound('APPOINTMENT_NOT_FOUND', 'Appointment not found.', 'అపాయింట్‌మెంట్ కనుగొనబడలేదు.');
  }

  if (appointment.type === 'physical') {
    throw ApiError.badRequest('NOT_A_VIDEO_APPOINTMENT', 'This appointment is scheduled for in-person physical consultation.');
  }

  const userIdStr = getUserId(user).toString();

  // 1. Participant Authorization Check
  let isAuthorized = user.role === 'admin';

  if (!isAuthorized && appointment.specialistId && appointment.specialistId.toString() === userIdStr) {
    isAuthorized = true;
  }

  if (!isAuthorized && appointment.participantIds && appointment.participantIds.some((p) => p.toString() === userIdStr)) {
    isAuthorized = true;
  }

  // Also check if user is the patient or assigned VHW/MO
  if (!isAuthorized && appointment.patientId) {
    const patient = await Patient.findById(appointment.patientId);
    if (patient) {
      if (patient._id.toString() === userIdStr || patient.registeredBy?.toString() === userIdStr) {
        isAuthorized = true;
      }
    }
  }

  if (!isAuthorized) {
    throw ApiError.forbidden(
      'VIDEO_ACCESS_DENIED',
      'You are not an authorized participant for this clinical consultation.',
      'ఈ సంప్రదింపుల్లో మీరు అధీకృత భాగస్వామి కాదు.'
    );
  }

  // 2. Time Window Check (<= 30 min window around appointment)
  // Window: 15 minutes before scheduled start to 30 minutes after scheduled end
  const now = Date.now();
  const startTime = new Date(appointment.scheduledStart).getTime();
  const endTime = new Date(appointment.scheduledEnd || startTime + 30 * 60 * 1000).getTime();

  const windowStart = startTime - 15 * 60 * 1000; // 15 mins before
  const windowEnd = endTime + 30 * 60 * 1000; // 30 mins after

  if (now < windowStart) {
    const minutesLeft = Math.ceil((windowStart - now) / 60000);
    throw ApiError.forbidden(
      'ROOM_NOT_YET_OPEN',
      `The video consultation room is not open yet. It will open ${minutesLeft} minute(s) before the appointment.`,
      'వీడియో గది ఇంకా తెరవబడలేదు.'
    );
  }

  if (now > windowEnd) {
    throw ApiError.forbidden(
      'ROOM_EXPIRED',
      'The scheduled consultation window for this appointment has expired.',
      'ఈ అపాయింట్‌మెంట్ సమయం ముగిసింది.'
    );
  }

  // 3. Generate short-lived Jitsi JWT Token (maximum 30 min duration)
  const remainingSeconds = Math.max(60, Math.min(1800, Math.floor((windowEnd - now) / 1000)));

  const payload = {
    context: {
      user: {
        id: userIdStr,
        name: user.fullName || user.username,
        email: user.email,
        role: user.role,
      },
      features: {
        recording: false, // Mandatory: Recording disabled by default
        livestreaming: false,
        transcription: false,
      },
    },
    aud: 'aarogya-drishti-telemedicine',
    iss: 'aarogya-drishti-server',
    sub: 'meet.jit.si',
    room: appointment.videoRoom?.roomName || `ad-tele-${appointment._id}`,
  };

  const roomToken = jwt.sign(payload, env.JWT_SECRET, { expiresIn: remainingSeconds });

  return {
    roomToken,
    roomName: payload.room,
    domain: appointment.videoRoom?.domain || 'meet.jit.si',
    recordingEnabled: false,
    expiresInSeconds: remainingSeconds,
    expiresAt: new Date(Date.now() + remainingSeconds * 1000),
  };
};

/**
 * Record consultation outcome by specialist
 */
export const recordConsultationOutcome = async ({ appointmentId, outcomeData, user }) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw ApiError.notFound('APPOINTMENT_NOT_FOUND', 'Appointment not found.', 'అపాయింట్‌మెంట్ కనుగొనబడలేదు.');
  }

  const userIdStr = getUserId(user).toString();
  if (user.role !== 'admin' && appointment.specialistId?.toString() !== userIdStr) {
    throw ApiError.forbidden(
      'SPECIALIST_UNAUTHORIZED',
      'Only the assigned specialist can record consultation outcomes.',
      'కేటాయించిన నిపుణులు మాత్రమే ఫలితాన్ని రికార్డ్ చేయగలరు.'
    );
  }

  const signedAt = new Date();
  const signaturePayload = JSON.stringify({
    appointmentId: appointment._id.toString(),
    specialistId: userIdStr,
    outcome: outcomeData.outcome,
    clinicalNotes: outcomeData.clinicalNotes,
    nextAction: outcomeData.nextAction,
    signedAt: signedAt.toISOString(),
  });
  const signatureHash = crypto.createHmac('sha256', env.JWT_SECRET).update(signaturePayload).digest('hex');

  const outcome = await ConsultationOutcome.create({
    appointmentId: appointment._id,
    screeningId: appointment.screeningId,
    patientId: appointment.patientId,
    specialistId: getUserId(user),
    clinicalNotes: outcomeData.clinicalNotes,
    outcome: outcomeData.outcome,
    investigationsAdvised: outcomeData.investigationsAdvised || [],
    followupRecommendation: outcomeData.followupRecommendation || { required: false },
    nextAction: outcomeData.nextAction,
    signedAt,
    signatureHash,
  });

  // Mark appointment completed
  appointment.status = 'completed';
  appointment.attendance = {
    outcome: 'completed',
    recordedBy: getUserId(user),
    at: signedAt,
  };
  await appointment.save();

  // Audit log
  await recordAuditEntry({
    entityType: 'ConsultationOutcome',
    entityId: outcome._id,
    action: 'CONSULTATION_OUTCOME_RECORDED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: appointment.patientId,
    metadata: {
      appointmentId: appointment._id,
      outcome: outcome.outcome,
      nextAction: outcome.nextAction,
    },
  });

  return outcome;
};

/**
 * List assigned cases / consultation requests for a specialist
 */
export const getAssignedCases = async ({ specialistId, user }) => {
  const targetSpecialistId = user.role === 'admin' ? specialistId || getUserId(user) : getUserId(user);

  const [appointments, requests] = await Promise.all([
    Appointment.find({
      specialistId: targetSpecialistId,
      status: { $in: ['scheduled', 'confirmed'] },
      isDeleted: false,
    })
      .populate('patientId', 'patientCode name approxAgeYears sex address')
      .populate('screeningId', 'symptomsSnapshot priorityHint visitDate')
      .sort({ scheduledStart: 1 })
      .lean(),

    ConsultationRequest.find({
      specialistId: targetSpecialistId,
      status: { $in: ['pending', 'assigned'] },
      isDeleted: false,
    })
      .populate('patientId', 'patientCode name approxAgeYears sex address')
      .populate('requestedBy', 'fullName email phcId')
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  return {
    scheduledAppointments: appointments,
    pendingRequests: requests,
  };
};
