import mongoose from 'mongoose';
import { NavigatorAssignment } from '../models/NavigatorAssignment.js';
import { ContactAttempt } from '../models/ContactAttempt.js';
import { FollowUpTask } from '../models/FollowUpTask.js';
import { TransportSupport } from '../models/TransportSupport.js';
import { MissedAppointmentReason, CODED_MISSED_REASONS } from '../models/MissedAppointmentReason.js';
import { Patient } from '../models/Patient.js';
import { Referral } from '../models/Referral.js';
import { Investigation } from '../models/Investigation.js';
import { ClinicalConclusion } from '../models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../models/TreatmentLinkage.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEntry } from './auditService.js';

const getUserId = (user) => user?._id || user?.userId || user?.id;

export const VALID_CLOSEOUT_REASONS = [
  'pathway_completed_disease_free',
  'pathway_completed_treatment_finished',
  'patient_deceased',
  'relocated_outside_district',
  'repeatedly_refused_treatment',
  'opted_out_formal_withdrawal',
];

/**
 * Assign navigator to patient
 */
export const assignNavigator = async ({
  patientId,
  navigatorId,
  notes,
  user,
}) => {
  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  // Deactivate prior assignments
  await NavigatorAssignment.updateMany(
    { patientId: patient._id, status: 'active' },
    { $set: { status: 'reassigned' } }
  );

  const assignment = await NavigatorAssignment.create({
    patientId: patient._id,
    navigatorId,
    assignedBy: getUserId(user),
    notes,
    status: 'active',
  });

  await recordAuditEntry({
    entityType: 'NavigatorAssignment',
    entityId: assignment._id,
    action: 'NAVIGATOR_ASSIGNED',
    actorId: getUserId(user),
    actorRole: user?.role || 'admin',
    patientId: patient._id,
    metadata: { navigatorId },
  });

  return assignment;
};

/**
 * Log patient contact attempt
 */
export const recordContactAttempt = async ({
  patientId,
  channel,
  outcome,
  notes,
  nextFollowUpDate,
  user,
}) => {
  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const activeAssignment = await NavigatorAssignment.findOne({
    patientId: patient._id,
    status: 'active',
  });

  const attempt = await ContactAttempt.create({
    patientId: patient._id,
    navigatorId: getUserId(user),
    assignmentId: activeAssignment?._id,
    channel,
    outcome,
    notes,
    nextFollowUpDate: nextFollowUpDate ? new Date(nextFollowUpDate) : undefined,
  });

  await recordAuditEntry({
    entityType: 'ContactAttempt',
    entityId: attempt._id,
    action: 'CONTACT_ATTEMPT_RECORDED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: patient._id,
    metadata: { channel, outcome },
  });

  return attempt;
};

/**
 * Create follow-up task
 */
export const createFollowUpTask = async ({
  patientId,
  referralId,
  appointmentId,
  investigationId,
  taskType,
  priority = 'routine',
  dueDate,
  notes,
  user,
}) => {
  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const task = await FollowUpTask.create({
    patientId: patient._id,
    navigatorId: getUserId(user),
    referralId,
    appointmentId,
    investigationId,
    taskType,
    priority,
    dueDate: new Date(dueDate),
    notes,
  });

  await recordAuditEntry({
    entityType: 'FollowUpTask',
    entityId: task._id,
    action: 'FOLLOW_UP_TASK_CREATED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: patient._id,
    metadata: { taskType, priority },
  });

  return task;
};

/**
 * Update follow-up task status
 */
export const updateFollowUpTask = async ({
  taskId,
  status,
  notes,
  user,
}) => {
  const task = await FollowUpTask.findById(taskId);
  if (!task || task.isDeleted) {
    throw ApiError.notFound('TASK_NOT_FOUND', 'Follow-up task not found.');
  }

  task.status = status;
  if (notes) task.notes = notes;
  if (status === 'completed') task.completedAt = new Date();
  await task.save();

  await recordAuditEntry({
    entityType: 'FollowUpTask',
    entityId: task._id,
    action: 'FOLLOW_UP_TASK_UPDATED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: task.patientId,
    metadata: { status },
  });

  return task;
};

/**
 * Request tribal/regional transport support
 */
export const requestTransportSupport = async ({
  patientId,
  facilityId,
  appointmentId,
  travelDate,
  transportMode,
  pickupLocation,
  escortRequired = false,
  escortName,
  stipendAmountInr = 0,
  notes,
  user,
}) => {
  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const transport = await TransportSupport.create({
    patientId: patient._id,
    navigatorId: getUserId(user),
    facilityId,
    appointmentId,
    travelDate: new Date(travelDate),
    transportMode,
    pickupLocation,
    escortRequired,
    escortName,
    stipendAmountInr,
    notes,
  });

  await recordAuditEntry({
    entityType: 'TransportSupport',
    entityId: transport._id,
    action: 'TRANSPORT_SUPPORT_REQUESTED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: patient._id,
    metadata: { transportMode, travelDate },
  });

  return transport;
};

/**
 * Record coded missed appointment reason
 */
export const recordMissedAppointmentReason = async ({
  patientId,
  appointmentId,
  referralId,
  codedReason,
  freeTextReason,
  resolutionPlan,
  user,
}) => {
  if (!CODED_MISSED_REASONS.includes(codedReason)) {
    throw ApiError.badRequest(
      'INVALID_MISSED_REASON',
      `Reason '${codedReason}' is not a valid coded reason. Valid reasons: [${CODED_MISSED_REASONS.join(', ')}].`
    );
  }

  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const reasonDoc = await MissedAppointmentReason.create({
    patientId: patient._id,
    appointmentId,
    referralId,
    codedReason,
    freeTextReason,
    resolutionPlan,
    recordedBy: getUserId(user),
  });

  // Automatically spawn an urgent follow-up task for navigation resolution
  await FollowUpTask.create({
    patientId: patient._id,
    navigatorId: getUserId(user),
    referralId,
    appointmentId,
    taskType: 'missed_visit_followup',
    priority: 'urgent',
    dueDate: new Date(Date.now() + 24 * 3600 * 1000), // due within 24h
    notes: `Missed visit due to ${codedReason}. Resolution plan: ${resolutionPlan || 'Contact and reschedule'}`,
  });

  await recordAuditEntry({
    entityType: 'MissedAppointmentReason',
    entityId: reasonDoc._id,
    action: 'MISSED_APPOINTMENT_REASON_RECORDED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: patient._id,
    metadata: { codedReason },
  });

  return reasonDoc;
};

/**
 * Patient Closeout Guard:
 * "Patient closes out only when pathway completed or documented exit reason."
 */
export const closeoutPatient = async ({
  patientId,
  reason,
  notes,
  user,
}) => {
  if (!VALID_CLOSEOUT_REASONS.includes(reason)) {
    throw ApiError.badRequest(
      'INVALID_CLOSEOUT_REASON',
      `Cannot close out patient. Reason must be one of: [${VALID_CLOSEOUT_REASONS.join(', ')}].`,
      'చెల్లుబాటు అయ్యే ముగింపు కారణం లేకుండా రోగి పాత్‌వేను మూసివేయడం సాధ్యం కాదు.'
    );
  }

  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  if (patient.closeout?.isClosed) {
    throw ApiError.badRequest('ALREADY_CLOSED_OUT', 'Patient pathway is already closed out.');
  }

  patient.pathwayStatus = 'closed_out';
  patient.closeout = {
    isClosed: true,
    closedAt: new Date(),
    closedBy: getUserId(user),
    reason,
    notes,
  };
  patient.version = (patient.version || 1) + 1;
  await patient.save();

  // Complete active navigator assignments
  await NavigatorAssignment.updateMany(
    { patientId: patient._id, status: 'active' },
    { $set: { status: 'closed' } }
  );

  // Complete pending follow up tasks
  await FollowUpTask.updateMany(
    { patientId: patient._id, status: { $in: ['pending', 'in_progress', 'escalated'] } },
    { $set: { status: 'completed', completedAt: new Date() } }
  );

  await recordAuditEntry({
    entityType: 'Patient',
    entityId: patient._id,
    action: 'PATIENT_PATHWAY_CLOSED_OUT',
    actorId: getUserId(user),
    actorRole: user?.role || 'mo',
    patientId: patient._id,
    metadata: { reason, notes },
  });

  return patient;
};

/**
 * Navigator Worklists (4 discrete categories)
 */
export const getNavigatorWorklists = async () => {
  const [
    pendingSpecialistAssessments,
    pendingInvestigations,
    malignantConclusions,
    treatmentInitiations,
    escalatedTasks,
    escalatedReferrals,
  ] = await Promise.all([
    // 1. Pending Specialist Assessments: Referrals in accepted or appointment_booked
    Referral.find({
      status: { $in: ['accepted', 'appointment_booked'] },
      isDeleted: false,
    })
      .populate('patientId', 'name patientCode approxAgeYears address')
      .populate('designatedHospital', 'name type')
      .lean(),

    // 2. Pending Investigations: Advised, scheduled, performed, or report_pending
    Investigation.find({
      status: { $in: ['advised', 'scheduled', 'performed', 'sample_collected', 'report_pending'] },
      isDeleted: false,
    })
      .populate('patientId', 'name patientCode approxAgeYears address')
      .populate('facility', 'name type')
      .lean(),

    // 3. Clinical Conclusions requiring treatment linkage
    ClinicalConclusion.find({
      category: { $in: ['pathology_confirmed_malignancy', 'precancer'] },
      isDeleted: false,
    }).distinct('patientId'),

    TreatmentLinkage.find({ isDeleted: false }).distinct('patientId'),

    // 4. Overdue Tasks and Escalated Referrals
    FollowUpTask.find({
      status: { $in: ['escalated', 'pending'] },
      dueDate: { $lt: new Date() },
      isDeleted: false,
    })
      .populate('patientId', 'name patientCode approxAgeYears address')
      .lean(),

    Referral.find({
      isEscalated: true,
      status: { $nin: ['assessed', 'cancelled'] },
      isDeleted: false,
    })
      .populate('patientId', 'name patientCode approxAgeYears address')
      .lean(),
  ]);

  // Patients who have confirmed malignancy/precancer but NO treatment linkage record
  const treatedPatientIds = new Set(treatmentInitiations.map((id) => id.toString()));
  const unlinkedPatientIds = malignantConclusions.filter((id) => !treatedPatientIds.has(id.toString()));

  const pendingTreatmentLinkage = await Patient.find({
    _id: { $in: unlinkedPatientIds },
    isDeleted: false,
    'closeout.isClosed': false,
  })
    .select('name patientCode approxAgeYears address pathwayStatus')
    .lean();

  const overdue = [
    ...escalatedTasks.map((t) => ({ type: 'task', item: t })),
    ...escalatedReferrals.map((r) => ({ type: 'referral', item: r })),
  ];

  return {
    pendingSpecialistAssessments: {
      count: pendingSpecialistAssessments.length,
      items: pendingSpecialistAssessments,
    },
    pendingInvestigations: {
      count: pendingInvestigations.length,
      items: pendingInvestigations,
    },
    pendingTreatmentLinkage: {
      count: pendingTreatmentLinkage.length,
      items: pendingTreatmentLinkage,
    },
    overdue: {
      count: overdue.length,
      items: overdue,
    },
  };
};
