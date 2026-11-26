import { Referral } from '../models/Referral.js';
import { Facility } from '../models/Facility.js';
import { Specialty } from '../models/Specialty.js';
import { Appointment } from '../models/Appointment.js';
import { Slot } from '../models/Slot.js';
import { Patient } from '../models/Patient.js';
import { Screening } from '../models/Screening.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEntry } from './auditService.js';
import { sendNotification } from './notificationService.js';
import { generateReferralSlipPdf } from '../utils/pdfGenerator.js';

const getUserId = (user) => user?._id || user?.userId || user?.id;

// Valid Referral State Machine Transitions
export const VALID_REFERRAL_TRANSITIONS = {
  created: ['accepted', 'cancelled'],
  accepted: ['appointment_booked', 'cancelled', 'missed'],
  appointment_booked: ['attended', 'missed', 'cancelled'],
  attended: ['assessed', 'missed'],
  missed: ['appointment_booked', 'cancelled'],
  assessed: [], // Terminal: Completed only on specialist assessment
  cancelled: [], // Terminal
};

/**
 * Validates and transitions referral state
 */
export const transitionReferralStatus = async ({
  referralId,
  newStatus,
  note = '',
  outcomeId = null,
  user,
}) => {
  const referral = await Referral.findById(referralId);
  if (!referral) {
    throw ApiError.notFound('REFERRAL_NOT_FOUND', 'Referral not found.', 'రెఫరల్ కనుగొనబడలేదు.');
  }

  const currentStatus = referral.status;
  const allowed = VALID_REFERRAL_TRANSITIONS[currentStatus] || [];

  if (!allowed.includes(newStatus)) {
    throw ApiError.badRequest(
      'ILLEGAL_STATUS_TRANSITION',
      `Illegal transition from '${currentStatus}' to '${newStatus}'. Allowed transitions: [${allowed.join(', ')}].`,
      `చెల్లని స్థితి మార్పు: '${currentStatus}' నుండి '${newStatus}'కి మార్చడం సాధ్యం కాదు.`
    );
  }

  // Non-negotiable rule: Referral completes ONLY when specialist assessment is recorded
  if (newStatus === 'assessed') {
    if (currentStatus !== 'attended') {
      throw ApiError.badRequest(
        'ASSESSMENT_REQUIRES_ATTENDANCE',
        'Referral can only be marked assessed after patient has attended the consultation.'
      );
    }
  }

  referral.status = newStatus;
  if (outcomeId) {
    referral.outcomeId = outcomeId;
  }

  referral.statusHistory.push({
    status: newStatus,
    updatedBy: getUserId(user),
    at: new Date(),
    note: note || `Referral status transitioned to ${newStatus}`,
  });

  referral.version = (referral.version || 1) + 1;
  await referral.save();

  // Audit log
  await recordAuditEntry({
    entityType: 'Referral',
    entityId: referral._id,
    action: `REFERRAL_STATUS_${newStatus.toUpperCase()}`,
    actorId: getUserId(user),
    actorRole: user?.role || 'system',
    patientId: referral.patientId,
    metadata: {
      previousStatus: currentStatus,
      newStatus,
      note,
    },
  });

  return referral;
};

/**
 * Hospital Action: Confirm / Accept Referral
 */
export const acceptReferral = async ({ referralId, designatedHospitalId, assignedSpecialistId, user }) => {
  const referral = await Referral.findById(referralId);
  if (!referral) {
    throw ApiError.notFound('REFERRAL_NOT_FOUND', 'Referral not found.');
  }

  if (designatedHospitalId) {
    referral.designatedHospital = designatedHospitalId;
    referral.toFacilityId = designatedHospitalId;
  }
  if (assignedSpecialistId) {
    referral.assignedSpecialist = assignedSpecialistId;
  }

  await referral.save();
  return transitionReferralStatus({
    referralId,
    newStatus: 'accepted',
    note: 'Referral confirmed and accepted by hospital desk.',
    user,
  });
};

/**
 * Hospital Action: Record Patient Attendance
 */
export const recordAttendance = async ({ referralId, attendedAt, user }) => {
  return transitionReferralStatus({
    referralId,
    newStatus: 'attended',
    note: `Patient physical/video check-in confirmed at ${attendedAt || new Date().toISOString()}`,
    user,
  });
};

/**
 * Hospital Action: Record Missed Visit
 */
export const recordMissedVisit = async ({ referralId, reason = '', user }) => {
  const updated = await transitionReferralStatus({
    referralId,
    newStatus: 'missed',
    note: reason ? `Missed visit: ${reason}` : 'Patient did not attend scheduled consultation.',
    user,
  });

  // Notify Patient Navigator to follow up
  if (updated.patientId) {
    await sendNotification({
      recipientId: getUserId(user),
      recipientRole: 'navigator',
      channel: 'in_app',
      title: 'Missed Hospital Referral Visit',
      messageEn: 'A patient has missed their hospital referral visit. Please arrange transport/counseling follow-up.',
      messageTe: 'రోగి రెఫరల్ అపాయింట్‌మెంట్‌కు హాజరుకాలేదు. దయచేసి సంప్రదించండి.',
      priority: 'urgent',
      metadata: { referralId: updated._id },
    });
  }

  return updated;
};

/**
 * Reschedule an appointment within policy (must be > 4 hours before scheduled start)
 */
export const rescheduleAppointment = async ({ appointmentId, newSlotId, user }) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw ApiError.notFound('APPOINTMENT_NOT_FOUND', 'Appointment not found.');
  }

  if (appointment.status === 'completed' || appointment.status === 'cancelled') {
    throw ApiError.badRequest('CANNOT_RESCHEDULE', `Cannot reschedule appointment in status '${appointment.status}'.`);
  }

  const now = Date.now();
  const scheduledTime = new Date(appointment.scheduledStart).getTime();
  const fourHoursMs = 4 * 60 * 60 * 1000;

  // Enforce Policy: No reschedule within 4 hours of appointment
  if (scheduledTime - now < fourHoursMs) {
    throw ApiError.badRequest(
      'RESCHEDULE_WINDOW_EXPIRED',
      'Appointments cannot be rescheduled within 4 hours of the scheduled time. Please contact patient navigation.',
      'అపాయింట్‌మెంట్ సమయానికి 4 గంటల ముందు రీషెడ్యూల్ చేయడం సాధ్యం కాదు.'
    );
  }

  // Atomically claim new slot
  const newSlot = await Slot.findOneAndUpdate(
    { _id: newSlotId, status: 'available', isDeleted: false },
    { $set: { status: 'booked', appointmentId: appointment._id } },
    { new: true }
  );

  if (!newSlot) {
    throw ApiError.conflict('SLOT_ALREADY_BOOKED', 'The selected new slot is no longer available.');
  }

  // Release old slot
  if (appointment.slotId) {
    await Slot.findByIdAndUpdate(appointment.slotId, {
      $set: { status: 'available', appointmentId: null },
    });
  }

  // Update appointment
  appointment.slotId = newSlot._id;
  appointment.scheduledStart = newSlot.startTime;
  appointment.scheduledEnd = newSlot.endTime;
  appointment.specialistId = newSlot.specialistId;
  appointment.status = 'scheduled';
  appointment.version = (appointment.version || 1) + 1;
  await appointment.save();

  // If referral linked, track reschedule count
  if (appointment.referralId) {
    const referral = await Referral.findById(appointment.referralId);
    if (referral) {
      referral.rescheduleCount = (referral.rescheduleCount || 0) + 1;
      if (referral.status === 'missed') {
        referral.status = 'appointment_booked';
      }
      await referral.save();
    }
  }

  // Audit log
  await recordAuditEntry({
    entityType: 'Appointment',
    entityId: appointment._id,
    action: 'APPOINTMENT_RESCHEDULED',
    actorId: getUserId(user),
    actorRole: user?.role || 'patient',
    patientId: appointment.patientId,
    metadata: {
      newSlotId,
      newScheduledStart: newSlot.startTime,
    },
  });

  return appointment;
};

/**
 * Cancel appointment within policy (> 4 hours before scheduled start)
 */
export const cancelAppointment = async ({ appointmentId, reason = '', user }) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) {
    throw ApiError.notFound('APPOINTMENT_NOT_FOUND', 'Appointment not found.');
  }

  const now = Date.now();
  const scheduledTime = new Date(appointment.scheduledStart).getTime();
  const fourHoursMs = 4 * 60 * 60 * 1000;

  if (scheduledTime - now < fourHoursMs) {
    throw ApiError.badRequest(
      'CANCEL_WINDOW_EXPIRED',
      'Appointments cannot be cancelled within 4 hours of the scheduled time.',
      'అపాయింట్‌మెంట్ సమయానికి 4 గంటల ముందు రద్దు చేయడం సాధ్యం కాదు.'
    );
  }

  // Release slot
  if (appointment.slotId) {
    await Slot.findByIdAndUpdate(appointment.slotId, {
      $set: { status: 'available', appointmentId: null },
    });
  }

  appointment.status = 'cancelled';
  appointment.attendance = {
    outcome: 'cancelled_by_patient',
    at: new Date(),
    missedReason: reason || 'Cancelled by user',
    recordedBy: getUserId(user),
  };
  await appointment.save();

  return appointment;
};

/**
 * Overdue Escalation Cron logic:
 * Emergency > 24h, Urgent > 48h, Routine > 7d (168h), Missed > 48h
 */
export const checkOverdueEscalations = async () => {
  const now = Date.now();
  const candidates = await Referral.find({
    status: { $in: ['created', 'accepted', 'missed'] },
    isDeleted: false,
  });

  const escalatedReferrals = [];

  for (const ref of candidates) {
    const elapsedHours = (now - new Date(ref.createdAt).getTime()) / (1000 * 60 * 60);
    let shouldEscalate = false;

    if (ref.status === 'missed') {
      const lastStatus = ref.statusHistory?.[ref.statusHistory.length - 1];
      const missedTime = lastStatus ? new Date(lastStatus.at).getTime() : new Date(ref.updatedAt).getTime();
      const missedElapsedHours = (now - missedTime) / (1000 * 60 * 60);
      if (missedElapsedHours > 48) {
        shouldEscalate = true;
      }
    } else {
      if (ref.priority === 'emergency' && elapsedHours > 24) {
        shouldEscalate = true;
      } else if (ref.priority === 'urgent' && elapsedHours > 48) {
        shouldEscalate = true;
      } else if (ref.priority === 'routine' && elapsedHours > 168) {
        shouldEscalate = true;
      }
    }

    if (shouldEscalate && !ref.isEscalated) {
      ref.isEscalated = true;
      ref.escalatedAt = new Date();
      ref.escalationLevel = (ref.escalationLevel || 0) + 1;
      await ref.save();

      // Dispatch high-priority escalation notification
      await sendNotification({
        recipientId: ref.assignedSpecialist || ref.toFacilityId || ref._id,
        recipientRole: 'navigator',
        channel: 'in_app',
        title: `OVERDUE REFERRAL ESCALATION (${ref.priority.toUpperCase()})`,
        messageEn: `Referral [${ref.referralCode || ref._id}] has exceeded SLA threshold. Urgent navigator outreach required.`,
        messageTe: `రెఫరల్ గడువు దాటింది. తక్షణ చర్య అవసరం.`,
        priority: 'urgent',
        metadata: { referralId: ref._id, priority: ref.priority },
      });

      // Audit log
      await recordAuditEntry({
        entityType: 'Referral',
        entityId: ref._id,
        action: 'REFERRAL_OVERDUE_ESCALATED',
        actorId: 'CRON_ESCALATION_SERVICE',
        actorRole: 'system',
        patientId: ref.patientId,
        metadata: {
          referralCode: ref.referralCode,
          priority: ref.priority,
          elapsedHours: Math.round(elapsedHours),
        },
      });

      escalatedReferrals.push(ref._id);
    }
  }

  return {
    escalatedCount: escalatedReferrals.length,
    escalatedReferrals,
  };
};

/**
 * Retrieve Referral Slip payload with bilingual instructions
 */
export const getReferralSlipData = async (referralId) => {
  const referral = await Referral.findById(referralId)
    .populate('patientId')
    .populate('designatedHospital')
    .populate('toFacilityId')
    .populate('assignedSpecialist', 'fullName specialty email')
    .lean();

  if (!referral) {
    throw ApiError.notFound('REFERRAL_NOT_FOUND', 'Referral not found.');
  }

  const patient = referral.patientId || {};
  const hospital = referral.designatedHospital || referral.toFacilityId || {};

  return {
    referralId: referral._id,
    referralCode: referral.referralCode || `REF-${referral._id.toString().slice(-6)}`,
    referralDate: referral.createdAt,
    priority: referral.priority || 'routine',
    status: referral.status,
    patient: {
      patientCode: patient.patientCode,
      name: patient.name,
      approxAgeYears: patient.approxAgeYears,
      sex: patient.sex,
      address: patient.address || {},
    },
    hospital: {
      name: hospital.name || 'District Cancer Center / Area Hospital',
      district: hospital.district || 'Alluri Sitharama Raju',
      mandal: hospital.mandal || 'Paderu',
      contactPhone: hospital.contactPhone || '104 / 108',
    },
    specialty: referral.specialty || 'Head & Neck Oncology',
    reason: referral.reasonText || referral.reason || 'Suspected mucosal lesion for specialist evaluation',
    instructions: {
      en: [
        'Present this referral slip at the Hospital Registration Desk.',
        'All consultations, diagnostics, and treatments are covered under Dr. YSR Aarogyasri.',
        'Contact your local VHW or call 104 for transport or navigator assistance.',
      ],
      te: [
        'దయచేసి ఈ రెఫరల్ స్లిప్‌ను ఆసుపత్రి రిజిస్ట్రేషన్ కౌంటర్‌లో చూపించండి.',
        'డాక్టర్ వైఎస్సార్ ఆరోగ్యశ్రీ కింద అన్ని సేవలు ఉచితంగా అందించబడతాయి.',
        'రవాణా లేదా సహాయం కోసం మీ గ్రామీణ ఆరోగ్య కార్యకర్తను లేదా 104ను సంప్రదించండి.',
      ],
    },
  };
};

/**
 * Generate PDF buffer for referral slip
 */
export const getReferralSlipPdfBuffer = async (referralId) => {
  const slipData = await getReferralSlipData(referralId);
  return generateReferralSlipPdf(slipData);
};

/**
 * Search facilities and hospitals
 */
export const searchFacilities = async ({ query = '', type, mandal, district, specialty }) => {
  const filter = { isActive: true };

  if (type) filter.type = type;
  if (mandal) filter.mandal = new RegExp(mandal, 'i');
  if (district) filter.district = new RegExp(district, 'i');
  if (specialty) filter.specialties = specialty;

  if (query) {
    filter.$or = [
      { name: new RegExp(query, 'i') },
      { code: new RegExp(query, 'i') },
      { mandal: new RegExp(query, 'i') },
    ];
  }

  return Facility.find(filter).sort({ name: 1 }).lean();
};

/**
 * List specialties
 */
export const listSpecialties = async () => {
  return Specialty.find({ isActive: true }).sort({ nameEn: 1 }).lean();
};
