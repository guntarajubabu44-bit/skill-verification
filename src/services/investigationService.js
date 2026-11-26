import crypto from 'crypto';
import mongoose from 'mongoose';
import { Investigation } from '../models/Investigation.js';
import { ClinicalConclusion } from '../models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../models/TreatmentLinkage.js';
import { Patient } from '../models/Patient.js';
import { Facility } from '../models/Facility.js';
import { ApiError } from '../utils/apiError.js';
import { env } from '../config/env.js';
import { savePrivateFile, readPrivateFile } from './storageService.js';
import { recordAuditEntry } from './auditService.js';

const getUserId = (user) => user?._id || user?.userId || user?.id;

// Valid Investigation State Machine Transitions
const ALLOWED_INVESTIGATION_TRANSITIONS = {
  advised: ['scheduled', 'cancelled'],
  scheduled: ['performed', 'sample_collected', 'cancelled'],
  performed: ['report_pending', 'report_received'],
  sample_collected: ['report_pending', 'report_received'],
  report_pending: ['report_received'],
  report_received: ['clinician_reviewed'],
  clinician_reviewed: ['next_action', 'closed'],
  next_action: ['closed'],
  closed: [],
  cancelled: [],
};

// Logistics statuses that diagnostic_staff is permitted to transition to
const DIAGNOSTIC_STAFF_ALLOWED_STATUSES = [
  'scheduled',
  'performed',
  'sample_collected',
  'report_pending',
  'report_received',
];

/**
 * Order a new investigation (mo, specialist, admin)
 */
export const orderInvestigation = async ({
  patientId,
  referralId,
  type,
  facilityId,
  clinicalIndication,
  anatomicalSite,
  user,
}) => {
  if (!['mo', 'specialist', 'admin'].includes(user?.role)) {
    throw ApiError.forbidden(
      'ROLE_NOT_AUTHORIZED',
      'Only Medical Officers or Specialists can order investigations.',
      'వైద్యాధికారులు లేదా నిపుణులు మాత్రమే పరిశోధనలను ఆదేశించగలరు.'
    );
  }

  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const investigation = await Investigation.create({
    patientId: patient._id,
    referralId: referralId || undefined,
    orderedBy: getUserId(user),
    facility: facilityId || user?.facilityId || undefined,
    facilityId: facilityId || user?.facilityId || undefined,
    type,
    status: 'advised',
    clinicalIndication,
    anatomicalSite,
    stageTimestamps: {
      advisedAt: new Date(),
    },
  });

  await recordAuditEntry({
    entityType: 'Investigation',
    entityId: investigation._id,
    action: 'INVESTIGATION_ORDERED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: patient._id,
    metadata: {
      type,
      facilityId,
    },
  });

  return investigation;
};

/**
 * Update investigation logistics / clinical status
 */
export const updateInvestigationStatus = async ({
  investigationId,
  targetStatus,
  notes,
  user,
}) => {
  const investigation = await Investigation.findById(investigationId);
  if (!investigation || investigation.isDeleted) {
    throw ApiError.notFound('INVESTIGATION_NOT_FOUND', 'Investigation not found.');
  }

  const currentStatus = investigation.status;

  // Diagnostic staff cannot record diagnoses or transition to clinician review
  if (user?.role === 'diagnostic_staff') {
    if (!DIAGNOSTIC_STAFF_ALLOWED_STATUSES.includes(targetStatus)) {
      throw ApiError.forbidden(
        'DIAGNOSTIC_STAFF_RESTRICTION',
        'Diagnostic staff can update logistics statuses only. Clinical diagnoses and reviews must be recorded by a medical officer or specialist.',
        'రోగనిర్ధారణ సిబ్బంది కేవలం లాజిస్టిక్స్ స్థితిని మాత్రమే నవీకరించగలరు.'
      );
    }
  }

  // Validate state machine jumps
  const allowed = ALLOWED_INVESTIGATION_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    throw ApiError.badRequest(
      'ILLEGAL_STATUS_TRANSITION',
      `Illegal transition from '${currentStatus}' to '${targetStatus}'. Allowed transitions: [${allowed.join(', ')}].`,
      `అక్రమ స్థితి మార్పు: '${currentStatus}' నుండి '${targetStatus}' కి మార్చడం సాధ్యం కాదు.`
    );
  }

  const now = new Date();
  const beforeState = investigation.toObject();

  investigation.status = targetStatus;
  investigation.version = (investigation.version || 1) + 1;

  // Set stage timestamp
  if (targetStatus === 'scheduled') investigation.stageTimestamps.scheduledAt = now;
  else if (targetStatus === 'performed') investigation.stageTimestamps.performedAt = now;
  else if (targetStatus === 'report_pending') investigation.stageTimestamps.reportPendingAt = now;
  else if (targetStatus === 'report_received') investigation.stageTimestamps.reportReceivedAt = now;
  else if (targetStatus === 'clinician_reviewed') investigation.stageTimestamps.clinicianReviewedAt = now;
  else if (targetStatus === 'next_action') investigation.stageTimestamps.nextActionAt = now;

  await investigation.save();

  await recordAuditEntry({
    entityType: 'Investigation',
    entityId: investigation._id,
    action: 'INVESTIGATION_STATUS_UPDATED',
    actorId: getUserId(user),
    actorRole: user?.role || 'system',
    patientId: investigation.patientId,
    beforeState,
    afterState: investigation.toObject(),
    metadata: {
      fromStatus: currentStatus,
      toStatus: targetStatus,
      notes,
    },
  });

  return investigation;
};

/**
 * Upload investigation report (Diagnostic staff, MO, Specialist)
 * Encrypted at rest via AES-256-GCM
 */
export const uploadInvestigationReport = async ({
  investigationId,
  fileBuffer,
  fileName = 'report.pdf',
  mime = 'application/pdf',
  logisticsSummary = '',
  user,
}) => {
  const investigation = await Investigation.findById(investigationId);
  if (!investigation || investigation.isDeleted) {
    throw ApiError.notFound('INVESTIGATION_NOT_FOUND', 'Investigation not found.');
  }

  // Save to private encrypted storage
  const ext = fileName.includes('.') ? fileName.substring(fileName.lastIndexOf('.')) : '.pdf';
  const storageResult = await savePrivateFile(fileBuffer, ext);

  const now = new Date();
  investigation.report = {
    storageKey: storageResult.storageKey,
    fileKey: storageResult.storageKey,
    fileName,
    fileSizeBytes: storageResult.fileSizeBytes,
    mime,
    sha256: storageResult.sha256,
    uploadedBy: getUserId(user),
    receivedAt: now,
    logisticsSummary,
    summaryText: logisticsSummary,
    isSimulated: false,
  };

  // If status is scheduled, performed, or report_pending, transition automatically to report_received
  if (['scheduled', 'performed', 'sample_collected', 'report_pending'].includes(investigation.status)) {
    investigation.status = 'report_received';
    investigation.stageTimestamps.reportReceivedAt = now;
  }

  investigation.version = (investigation.version || 1) + 1;
  await investigation.save();

  await recordAuditEntry({
    entityType: 'Investigation',
    entityId: investigation._id,
    action: 'INVESTIGATION_REPORT_UPLOADED',
    actorId: getUserId(user),
    actorRole: user?.role || 'diagnostic_staff',
    patientId: investigation.patientId,
    metadata: {
      storageKey: storageResult.storageKey,
      sha256: storageResult.sha256,
      fileName,
    },
  });

  return investigation;
};

/**
 * Clinician review of investigation findings (mo, specialist only)
 */
export const reviewInvestigationReport = async ({
  investigationId,
  clinicalFindings,
  decision,
  nextAction,
  user,
}) => {
  if (!['mo', 'specialist'].includes(user?.role)) {
    throw ApiError.forbidden(
      'CLINICIAN_ONLY',
      'Only Medical Officers or Specialists can record clinical review notes on investigations.',
      'వైద్యాధికారులు లేదా నిపుణులు మాత్రమే సమీక్షా వివరాలను నమోదు చేయగలరు.'
    );
  }

  const investigation = await Investigation.findById(investigationId);
  if (!investigation || investigation.isDeleted) {
    throw ApiError.notFound('INVESTIGATION_NOT_FOUND', 'Investigation not found.');
  }

  if (investigation.status === 'advised' || investigation.status === 'scheduled') {
    throw ApiError.badRequest(
      'REPORT_NOT_READY',
      `Cannot review investigation in status '${investigation.status}'. Report must be received first.`
    );
  }

  const now = new Date();
  const signaturePayload = `${investigation._id}|${clinicalFindings}|${decision}|${getUserId(user)}|${now.toISOString()}`;
  const signatureHash = crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(signaturePayload)
    .digest('hex');

  investigation.clinicianReview = {
    reviewedBy: getUserId(user),
    reviewedAt: now,
    clinicalFindings,
    decision,
    nextAction,
    signatureHash,
  };

  investigation.reviewedBy = getUserId(user);
  investigation.reviewedAt = now;
  investigation.nextAction = nextAction;
  investigation.status = nextAction ? 'next_action' : 'clinician_reviewed';
  investigation.stageTimestamps.clinicianReviewedAt = now;
  if (nextAction) {
    investigation.stageTimestamps.nextActionAt = now;
  }
  investigation.version = (investigation.version || 1) + 1;

  await investigation.save();

  await recordAuditEntry({
    entityType: 'Investigation',
    entityId: investigation._id,
    action: 'INVESTIGATION_CLINICIAN_REVIEWED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: investigation.patientId,
    metadata: {
      decision,
      nextAction,
      signatureHash,
    },
  });

  return investigation;
};

/**
 * Create ClinicalConclusion
 * Rules:
 * 1. Role: mo or specialist only.
 * 2. Guard: AI result alone can NEVER create a ClinicalConclusion.
 * 3. Pathology link required for pathology_confirmed_malignancy.
 */
export const createClinicalConclusion = async ({
  patientId,
  referralId,
  screeningId,
  investigationId,
  pathologyReportRef,
  category,
  anatomicalSite,
  clinicalFindings,
  icdCode,
  staging,
  provisionalRecommendation,
  user,
  source,
}) => {
  // Guard: AI result alone can never establish a ClinicalConclusion
  if (source === 'ai' || !user || user.role === 'ai') {
    throw ApiError.forbidden(
      'AI_CANNOT_CONCLUDE',
      'AI advisory results alone can never establish a clinical conclusion. Clinician sign-off is mandatory.',
      'AI ఫలితాలు స్వతంత్రంగా రోగ నిర్ధారణ చేయలేవు. వైద్యుని నిర్ధారణ తప్పనిసరి.'
    );
  }

  // Role check: Only MO or Specialist
  if (!['mo', 'specialist'].includes(user.role)) {
    throw ApiError.forbidden(
      'CLINICIAN_SIGNATURE_REQUIRED',
      'Only Medical Officers or Specialists are legally permitted to record a Clinical Conclusion.',
      'వైద్యాధికారులు లేదా నిపుణులు మాత్రమే క్లినికల్ ముగింపును నమోదు చేయగలరు.'
    );
  }

  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient not found.');
  }

  // Pathology link guard
  if (category === 'pathology_confirmed_malignancy') {
    if (!investigationId || !pathologyReportRef) {
      throw ApiError.badRequest(
        'PATHOLOGY_REPORT_REQUIRED',
        "Category 'pathology_confirmed_malignancy' mandates a verified investigationId and pathologyReportRef.",
        'పాథాలజీ నిర్ధారిత క్యాన్సర్‌కు బయాప్సీ లేదా హిస్టోపాథాలజీ నివేదిక సూచన తప్పనిసరి.'
      );
    }

    const investigation = await Investigation.findById(investigationId);
    if (!investigation || investigation.isDeleted) {
      throw ApiError.badRequest(
        'PATHOLOGY_REPORT_REQUIRED',
        'Referenced pathology investigation record does not exist.'
      );
    }

    if (!['biopsy', 'histopathology'].includes(investigation.type)) {
      throw ApiError.badRequest(
        'PATHOLOGY_REPORT_REQUIRED',
        `Referenced investigation type '${investigation.type}' is not a valid biopsy or histopathology test.`
      );
    }

    if (!investigation.report?.storageKey && !investigation.report?.fileKey) {
      throw ApiError.badRequest(
        'PATHOLOGY_REPORT_REQUIRED',
        'Referenced pathology investigation lacks an uploaded report file.'
      );
    }
  }

  const signedAt = new Date();
  const signaturePayload = `${patientId}|${category}|${anatomicalSite}|${clinicalFindings}|${getUserId(user)}|${signedAt.toISOString()}`;
  const signatureHash = crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(signaturePayload)
    .digest('hex');

  const conclusion = await ClinicalConclusion.create({
    patientId: patient._id,
    referralId: referralId || undefined,
    screeningId: screeningId || undefined,
    investigationId: investigationId || undefined,
    pathologyReportRef: pathologyReportRef || undefined,
    category,
    anatomicalSite,
    clinicalFindings,
    icdCode,
    staging,
    provisionalRecommendation,
    signedBy: getUserId(user),
    signedByRole: user.role,
    signedAt,
    signatureHash,
  });

  await recordAuditEntry({
    entityType: 'ClinicalConclusion',
    entityId: conclusion._id,
    action: 'CLINICAL_CONCLUSION_RECORDED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: patient._id,
    metadata: {
      category,
      anatomicalSite,
      signatureHash,
    },
  });

  return conclusion;
};

/**
 * Link patient to cancer treatment at a designated facility
 */
export const createTreatmentLinkage = async ({
  patientId,
  conclusionId,
  facilityId,
  treatmentType,
  status = 'planned',
  initiationDate,
  treatingOncologist,
  notes,
  regimenDetails,
  financialScheme,
  user,
}) => {
  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient not found.');
  }

  const facility = await Facility.findById(facilityId);
  if (!facility || facility.isDeleted) {
    throw ApiError.notFound('FACILITY_NOT_FOUND', 'Facility not found.');
  }

  const linkage = await TreatmentLinkage.create({
    patientId: patient._id,
    conclusionId: conclusionId || undefined,
    facility: facility._id,
    treatmentType,
    status,
    initiationDate: new Date(initiationDate),
    treatingOncologist,
    notes,
    regimenDetails,
    financialScheme,
  });

  await recordAuditEntry({
    entityType: 'TreatmentLinkage',
    entityId: linkage._id,
    action: 'TREATMENT_LINKAGE_CREATED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: patient._id,
    metadata: {
      facilityId: facility._id,
      treatmentType,
      status,
    },
  });

  return linkage;
};

/**
 * Update treatment linkage status (e.g., initiated -> in_progress -> completed)
 */
export const updateTreatmentStatus = async ({
  linkageId,
  status,
  completionDate,
  notes,
  user,
}) => {
  const linkage = await TreatmentLinkage.findById(linkageId);
  if (!linkage || linkage.isDeleted) {
    throw ApiError.notFound('TREATMENT_LINKAGE_NOT_FOUND', 'Treatment linkage record not found.');
  }

  const beforeState = linkage.toObject();
  linkage.status = status;
  if (completionDate) {
    linkage.completionDate = new Date(completionDate);
  }
  if (notes) {
    linkage.notes = notes;
  }
  linkage.version = (linkage.version || 1) + 1;
  await linkage.save();

  await recordAuditEntry({
    entityType: 'TreatmentLinkage',
    entityId: linkage._id,
    action: 'TREATMENT_STATUS_UPDATED',
    actorId: getUserId(user),
    actorRole: user?.role || 'navigator',
    patientId: linkage.patientId,
    beforeState,
    afterState: linkage.toObject(),
    metadata: {
      newStatus: status,
    },
  });

  return linkage;
};
