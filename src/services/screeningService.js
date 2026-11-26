import { Screening } from '../models/Screening.js';
import { Patient } from '../models/Patient.js';
import { Consent } from '../models/Consent.js';
import { ImageMeta } from '../models/ImageMeta.js';
import { ApiError } from '../utils/apiError.js';
import { validateImageBuffer, analyzeImageQuality } from './imageQualityService.js';
import { savePrivateFile, generateSignedImageUrl } from './storageService.js';
import { createAuditEntry } from './auditService.js';

export const createScreening = async (data, vhwUser) => {
  const { patientId, symptomsSnapshot, exposureSnapshot, priorityHint, clientRef, notes } = data;

  const patient = await Patient.findOne({ _id: patientId, isDeleted: false });
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
  }

  // Enforce Consent Gate: Block screening creation without active examination consent
  const hasConsent = await Consent.hasActiveConsent(patient._id, 'examination');
  if (!hasConsent) {
    throw ApiError.forbidden(
      'ACTIVE_CONSENT_REQUIRED',
      'Cannot create screening: Patient has not granted active examination consent.',
      'స్క్రీనింగ్ సృష్టించలేరు: రోగి చురుకైన పరీక్ష సమ్మతిని మంజూరు చేయలేదు.'
    );
  }

  // Idempotency check via clientRef
  if (clientRef) {
    const existing = await Screening.findOne({ clientRef });
    if (existing) {
      return existing;
    }
  }

  const screening = await Screening.create({
    patientId: patient._id,
    vhwId: vhwUser._id,
    phcId: patient.address?.phc || vhwUser.phcId,
    symptomsSnapshot: symptomsSnapshot || patient.symptoms || [],
    exposureSnapshot: exposureSnapshot || patient.exposures || [],
    priorityHint: priorityHint || 'routine',
    clientRef,
    clientId: clientRef,
    notes,
    status: 'submitted',
    submittedAt: new Date(),
    version: 1,
  });

  await createAuditEntry({
    actorId: vhwUser._id,
    actorRole: vhwUser.role,
    action: 'SCREENING_SUBMITTED',
    resourceType: 'Screening',
    resourceId: screening._id,
    patientId: patient._id,
    afterState: {
      screeningId: screening._id.toString(),
      status: screening.status,
      priorityHint: screening.priorityHint,
    },
    version: 1,
  });

  return screening;
};

export const attachImageToScreening = async ({ screeningId, siteTag, annotationJson, buffer, user }) => {
  const screening = await Screening.findById(screeningId);
  if (!screening) {
    throw ApiError.notFound('SCREENING_NOT_FOUND', 'Screening not found.', 'స్క్రీనింగ్ కనుగొనబడలేదు.');
  }

  // 1. Validate magic bytes and format
  const fileValidation = validateImageBuffer(buffer);

  // 2. Automated Image Quality Check via Sharp (Blur, Darkness, Glare)
  const qualityAssessment = await analyzeImageQuality(buffer);

  // 3. Save buffer encrypted at rest in private storage
  const ext = fileValidation.detectedMime === 'image/png' ? '.png' : '.jpg';
  const storedFile = await savePrivateFile(buffer, ext);

  // 4. Create Image metadata
  const imageMeta = await ImageMeta.create({
    screeningId: screening._id,
    patientId: screening.patientId,
    siteTag,
    storageKey: storedFile.storageKey,
    fileMime: fileValidation.detectedMime,
    fileSizeBytes: storedFile.fileSizeBytes,
    sha256: storedFile.sha256,
    annotationJson: annotationJson || {},
    qualityAssessment,
    isEncrypted: true,
    uploadedBy: user._id,
    status: qualityAssessment.verdict === 'fail' ? 'rejected' : 'accepted',
  });

  // Attach to screening
  screening.imageIds.push(imageMeta._id);
  await screening.save();

  // Generate signed access URL (15 min window)
  const signedUrl = generateSignedImageUrl(imageMeta._id);

  await createAuditEntry({
    actorId: user._id,
    actorRole: user.role,
    action: 'CLINICAL_IMAGE_UPLOADED',
    resourceType: 'ImageMeta',
    resourceId: imageMeta._id,
    patientId: screening.patientId,
    afterState: {
      siteTag,
      verdict: qualityAssessment.verdict,
      sha256: storedFile.sha256,
    },
    version: 1,
  });

  return {
    imageMeta,
    qualityAssessment,
    signedUrl,
  };
};

export const getVhwTasks = async (vhwUser) => {
  const phcFilter = vhwUser.phcId ? { phcId: vhwUser.phcId } : {};

  const [pendingRecaptures, pendingDrafts] = await Promise.all([
    Screening.find({
      ...phcFilter,
      status: 'recapture_requested',
      isDeleted: false,
    }).populate('patientId', 'patientCode name approxAgeYears address'),
    Screening.find({
      vhwId: vhwUser._id,
      status: 'draft',
      isDeleted: false,
    }).populate('patientId', 'patientCode name approxAgeYears address'),
  ]);

  return {
    pendingRecaptures,
    pendingDrafts,
    totalPendingTasks: pendingRecaptures.length + pendingDrafts.length,
  };
};
