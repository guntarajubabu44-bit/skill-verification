import crypto from 'crypto';
import { ClinicalReview } from '../models/ClinicalReview.js';
import { Screening } from '../models/Screening.js';
import { Patient } from '../models/Patient.js';
import { AIResult } from '../models/AIResult.js';
import { Referral } from '../models/Referral.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEntry } from './auditService.js';
import { env } from '../config/env.js';

const getUserId = (user) => user?._id || user?.userId || user?.id;

/**
 * Computes a tamper-evident cryptographic HMAC signature for a clinical note
 */
export const computeSignatureHash = (reviewData) => {
  const payload = JSON.stringify({
    screeningId: reviewData.screeningId?.toString(),
    reviewerId: reviewData.reviewerId?.toString(),
    action: reviewData.action,
    clinicalFindings: reviewData.clinicalFindings,
    decision: reviewData.decision,
    notes: reviewData.notes,
    signedAt: reviewData.signedAt instanceof Date ? reviewData.signedAt.toISOString() : reviewData.signedAt,
    version: reviewData.version || 1,
  });

  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(payload)
    .digest('hex');
};

/**
 * Validates clinician PHC assignment to prevent cross-PHC data tampering
 */
export const enforcePhcScope = (user, screening) => {
  if (user.role === 'admin') {
    return true;
  }

  const userPhc = user.phcId?.trim().toUpperCase();
  const screeningPhc = screening.phcId?.trim().toUpperCase();

  if (!userPhc || !screeningPhc || userPhc !== screeningPhc) {
    throw ApiError.forbidden(
      'CROSS_PHC_ACCESS_DENIED',
      `Access denied. You are assigned to PHC [${userPhc || 'NONE'}], but screening is under PHC [${screeningPhc || 'UNASSIGNED'}].`,
      'ప్రాప్యత నిరాకరించబడింది. మీరు మీ కేటాయించిన PHC పరిధిలోని స్క్రీనింగ్‌లను మాత్రమే సమీక్షించగలరు.'
    );
  }
  return true;
};

/**
 * Retrieve Medical Officer Review Queue filtered by PHC, priority, status, and SLA age
 */
export const getReviewQueue = async ({ user, filters = {} }) => {
  const query = { isDeleted: false };

  // 1. Enforce MO assigned PHC
  if (user.role === 'mo') {
    query.phcId = user.phcId;
  } else if (filters.phcId) {
    query.phcId = filters.phcId;
  }

  // 2. Filter by status
  if (filters.status) {
    query.status = filters.status;
  } else {
    query.status = { $in: ['submitted', 'under_review', 'recapture_requested'] };
  }

  // 3. Filter by priority
  if (filters.priority) {
    query.priorityHint = filters.priority;
  }

  const page = parseInt(filters.page, 10) || 1;
  const limit = parseInt(filters.limit, 10) || 20;
  const skip = (page - 1) * limit;

  // 4. Retrieve candidate screenings
  const screenings = await Screening.find(query)
    .sort({ priorityHint: -1, createdAt: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const total = await Screening.countDocuments(query);

  // 5. Populate patient data, SLA age, and latest AI advisory result
  const enrichedQueue = await Promise.all(
    screenings.map(async (scr) => {
      const patient = await Patient.findById(scr.patientId)
        .select('patientCode name approxAgeYears sex address contactPhoneHash')
        .lean();

      // Calculate SLA age in hours
      const submitTime = new Date(scr.submittedAt || scr.createdAt || Date.now()).getTime();
      const slaAgeHours = Math.floor((Date.now() - submitTime) / (1000 * 60 * 60));

      // Separate collection query: AIResult is stored in separate collection and is purely advisory
      const latestAI = await AIResult.findOne({ screeningId: scr._id })
        .sort({ timestamp: -1 })
        .select('state structuredFindings confidence disclaimer timestamp')
        .lean();

      return {
        screeningId: scr._id,
        status: scr.status,
        priorityHint: scr.priorityHint,
        submittedAt: scr.submittedAt || scr.createdAt,
        slaAgeHours,
        phcId: scr.phcId,
        patient: patient || null,
        symptomsSnapshot: scr.symptomsSnapshot,
        exposureSnapshot: scr.exposureSnapshot,
        imageCount: scr.imageIds?.length || 0,
        latestAIResult: latestAI || null,
      };
    })
  );

  // Filter by min SLA age if specified
  let finalQueue = enrichedQueue;
  if (filters.minSlaHours) {
    const minHours = parseInt(filters.minSlaHours, 10);
    finalQueue = enrichedQueue.filter((item) => item.slaAgeHours >= minHours);
  }

  return {
    queue: finalQueue,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

/**
 * Submit signed clinical review note by Medical Officer
 */
export const submitReview = async ({ screeningId, reviewData, user }) => {
  const screening = await Screening.findById(screeningId);
  if (!screening) {
    throw ApiError.notFound('SCREENING_NOT_FOUND', 'Screening record not found.', 'స్క్రీనింగ్ రికార్డు కనుగొనబడలేదు.');
  }

  // Enforce PHC Scope
  enforcePhcScope(user, screening);

  const signedAt = new Date();
  const signatureHash = computeSignatureHash({
    screeningId: screening._id,
    reviewerId: getUserId(user),
    action: reviewData.action,
    clinicalFindings: reviewData.clinicalFindings,
    decision: reviewData.decision,
    notes: reviewData.notes || '',
    signedAt,
    version: 1,
  });

  // Create separate ClinicalReview document (in doctorReviews collection)
  const review = await ClinicalReview.create({
    screeningId: screening._id,
    patientId: screening.patientId,
    reviewerId: getUserId(user),
    reviewerRole: user.role,
    reviewerPhcId: user.phcId || screening.phcId,
    action: reviewData.action,
    aiStance: reviewData.aiStance || undefined,
    clinicalFindings: reviewData.clinicalFindings,
    decision: reviewData.decision,
    notes: reviewData.notes || '',
    status: 'signed',
    isSigned: true,
    signedAt,
    signatureHash,
    version: 1,
    isLatestVersion: true,
  });

  // Update screening status based on clinical decision
  if (reviewData.action === 'request_recapture' || reviewData.decision === 'recapture_required') {
    screening.status = 'recapture_requested';
  } else if (reviewData.action === 'defer') {
    screening.status = 'under_review';
  } else {
    screening.status = 'reviewed';
  }

  screening.version = (screening.version || 1) + 1;
  await screening.save();

  // Audit log with reviewer identity and authoritative server timestamp
  await recordAuditEntry({
    entityType: 'ClinicalReview',
    entityId: review._id,
    action: 'CLINICAL_REVIEW_SIGNED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: screening.patientId,
    metadata: {
      screeningId: screening._id,
      action: review.action,
      decision: review.decision,
      phcId: review.reviewerPhcId,
      signatureHash,
    },
  });

  return review;
};

/**
 * Amend an existing signed review note (creates a new version, preserving immutability of the old)
 */
export const amendReview = async ({ reviewId, amendmentData, user }) => {
  const previousReview = await ClinicalReview.findById(reviewId);
  if (!previousReview) {
    throw ApiError.notFound('REVIEW_NOT_FOUND', 'Clinical review not found.', 'క్లినికల్ సమీక్ష కనుగొనబడలేదు.');
  }

  const screening = await Screening.findById(previousReview.screeningId);
  if (!screening) {
    throw ApiError.notFound('SCREENING_NOT_FOUND', 'Associated screening not found.', 'స్క్రీనింగ్ కనుగొనబడలేదు.');
  }

  enforcePhcScope(user, screening);

  const signedAt = new Date();
  const nextVersion = previousReview.version + 1;

  const signatureHash = computeSignatureHash({
    screeningId: previousReview.screeningId,
    reviewerId: getUserId(user),
    action: amendmentData.action || previousReview.action,
    clinicalFindings: amendmentData.clinicalFindings,
    decision: amendmentData.decision,
    notes: amendmentData.notes,
    signedAt,
    version: nextVersion,
  });

  // 1. Create new amended review version
  const amendedReview = await ClinicalReview.create({
    screeningId: previousReview.screeningId,
    patientId: previousReview.patientId,
    reviewerId: getUserId(user),
    reviewerRole: user.role,
    reviewerPhcId: user.phcId || screening.phcId,
    action: amendmentData.action || previousReview.action,
    clinicalFindings: amendmentData.clinicalFindings,
    decision: amendmentData.decision,
    notes: amendmentData.notes,
    status: 'signed',
    isSigned: true,
    signedAt,
    signatureHash,
    version: nextVersion,
    parentReviewId: previousReview._id,
    isLatestVersion: true,
    isAmended: false,
  });

  // 2. Mark previous review superseded
  previousReview.status = 'superseded';
  previousReview.isLatestVersion = false;
  previousReview.isAmended = true;
  await previousReview.save();

  // Audit log
  await recordAuditEntry({
    entityType: 'ClinicalReview',
    entityId: amendedReview._id,
    action: 'CLINICAL_REVIEW_AMENDED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: screening.patientId,
    metadata: {
      screeningId: screening._id,
      parentReviewId: previousReview._id,
      previousVersion: previousReview.version,
      newVersion: nextVersion,
      signatureHash,
    },
  });

  return amendedReview;
};

/**
 * Request image recapture with specific guidance for the village health worker
 */
export const requestRecapture = async ({ screeningId, recaptureData, user }) => {
  const screening = await Screening.findById(screeningId);
  if (!screening) {
    throw ApiError.notFound('SCREENING_NOT_FOUND', 'Screening record not found.', 'స్క్రీనింగ్ రికార్డు కనుగొనబడలేదు.');
  }

  enforcePhcScope(user, screening);

  const signedAt = new Date();
  const signatureHash = computeSignatureHash({
    screeningId: screening._id,
    reviewerId: getUserId(user),
    action: 'request_recapture',
    clinicalFindings: {
      reason: recaptureData.reason,
      siteTags: recaptureData.siteTags || [],
      instructionsForVhw: recaptureData.instructionsForVhw || '',
    },
    decision: 'recapture_required',
    notes: recaptureData.reason,
    signedAt,
    version: 1,
  });

  const review = await ClinicalReview.create({
    screeningId: screening._id,
    patientId: screening.patientId,
    reviewerId: getUserId(user),
    reviewerRole: user.role,
    reviewerPhcId: user.phcId || screening.phcId,
    action: 'request_recapture',
    clinicalFindings: {
      reason: recaptureData.reason,
      siteTags: recaptureData.siteTags || [],
      instructionsForVhw: recaptureData.instructionsForVhw || '',
    },
    decision: 'recapture_required',
    notes: recaptureData.reason,
    status: 'signed',
    isSigned: true,
    signedAt,
    signatureHash,
    version: 1,
  });

  // Update screening status
  screening.status = 'recapture_requested';
  screening.version = (screening.version || 1) + 1;
  await screening.save();

  // Audit log
  await recordAuditEntry({
    entityType: 'ClinicalReview',
    entityId: review._id,
    action: 'RECAPTURE_REQUESTED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: screening.patientId,
    metadata: {
      screeningId: screening._id,
      siteTags: recaptureData.siteTags,
      reason: recaptureData.reason,
    },
  });

  return review;
};

/**
 * Create a referral directly from a clinical review
 */
export const createReferralFromReview = async ({ screeningId, referralData, user }) => {
  const screening = await Screening.findById(screeningId);
  if (!screening) {
    throw ApiError.notFound('SCREENING_NOT_FOUND', 'Screening record not found.', 'స్క్రీనింగ్ రికార్డు కనుగొనబడలేదు.');
  }

  enforcePhcScope(user, screening);

  const latestReview = await ClinicalReview.findOne({ screeningId: screening._id, isLatestVersion: true });

  const randomSeq = Math.floor(100000 + Math.random() * 900000);
  const referralCode = `REF-${user.phcId?.substring(0, 4) || 'GEN'}-${Date.now().toString().slice(-4)}${randomSeq}`;

  const referral = await Referral.create({
    referralCode,
    patientId: screening.patientId,
    screeningId: screening._id,
    reviewId: latestReview?._id || null,
    specialty: referralData.specialty || 'oncology',
    priority: referralData.priority || 'routine',
    reasonText: referralData.reasonText,
    status: 'created',
    statusHistory: [
      {
        status: 'created',
        updatedBy: getUserId(user),
        timestamp: new Date(),
        notes: 'Referral created during PHC Medical Officer clinical review.',
      },
    ],
  });

  // Audit log
  await recordAuditEntry({
    entityType: 'Referral',
    entityId: referral._id,
    action: 'REFERRAL_INITIATED',
    actorId: getUserId(user),
    actorRole: user.role,
    patientId: screening.patientId,
    metadata: {
      screeningId: screening._id,
      referralCode,
      priority: referral.priority,
    },
  });

  return referral;
};

/**
 * Retrieve all reviews for a screening
 */
export const getReviewsForScreening = async (screeningId, user) => {
  const screening = await Screening.findById(screeningId);
  if (!screening) {
    throw ApiError.notFound('SCREENING_NOT_FOUND', 'Screening record not found.', 'స్క్రీనింగ్ రికార్డు కనుగొనబడలేదు.');
  }

  if (user.role === 'mo') {
    enforcePhcScope(user, screening);
  }

  return ClinicalReview.find({ screeningId, isDeleted: false })
    .sort({ version: -1 })
    .populate('reviewerId', 'fullName role email')
    .lean();
};
