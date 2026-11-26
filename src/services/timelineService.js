import { Patient } from '../models/Patient.js';
import { Consent } from '../models/Consent.js';
import { Screening } from '../models/Screening.js';
import { ImageMeta } from '../models/ImageMeta.js';
import { AIResult } from '../models/AIResult.js';
import { ClinicalReview } from '../models/ClinicalReview.js';
import { Appointment } from '../models/Appointment.js';
import { ConsultationOutcome } from '../models/ConsultationOutcome.js';
import { Referral } from '../models/Referral.js';
import { Investigation } from '../models/Investigation.js';
import { ClinicalConclusion } from '../models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../models/TreatmentLinkage.js';
import { ApiError } from '../utils/apiError.js';
import { recordAuditEntry } from './auditService.js';

const getUserId = (user) => user?._id || user?.userId || user?.id;

/**
 * Access Verification & Break-Glass Gate for Patient Data
 */
export const verifyPatientAccess = async ({
  patient,
  user,
  breakGlassHeader,
  breakGlassReasonHeader,
  ipAddress,
  userAgent,
}) => {
  if (!patient || !user) {
    throw ApiError.unauthorized('AUTH_REQUIRED', 'Authentication required.');
  }

  // District Administration has NO access to patient-level identifiable records (DPDP Act data minimization)
  if (user.role === 'district_admin') {
    throw ApiError.forbidden(
      'INSUFFICIENT_PERMISSIONS',
      'District Administration has access to de-identified aggregates only. Access to individual patient records is prohibited under DPDP Act data minimization.',
      'జిల్లా పరిపాలనకు కేవలం సమగ్ర గణాంకాల యాక్సెస్ మాత్రమే ఉంటుంది. వ్యక్తిగత రోగి రికార్డుల యాక్సెస్ నిషేధించబడింది.'
    );
  }

  // System Administrator has authorized district-wide governance access
  if (user.role === 'admin') {
    return { allowed: true, isBreakGlass: false };
  }

  // Patient reading their own record
  if (user.role === 'patient') {
    const isSelf =
      (user.patientId && user.patientId.toString() === patient._id.toString()) ||
      (patient.userId && patient.userId.toString() === user._id.toString()) ||
      user._id?.toString() === patient.registeredBy?.toString();
    if (isSelf) {
      return { allowed: true, isBreakGlass: false };
    }
  }

  // VHW assigned to same village or who registered the patient
  if (user.role === 'vhw') {
    if (
      user._id.toString() === patient.registeredBy?.toString() ||
      (user.village && patient.address?.village && user.village === patient.address.village)
    ) {
      return { allowed: true, isBreakGlass: false };
    }
  }

  // Medical Officer assigned to same PHC
  if (user.role === 'mo') {
    if (user.phcId && patient.address?.phc && user.phcId === patient.address.phc) {
      return { allowed: true, isBreakGlass: false };
    }
  }

  // Specialist assigned to an active referral or appointment
  if (user.role === 'specialist') {
    const [assignedRef, assignedAppt] = await Promise.all([
      Referral.exists({
        patientId: patient._id,
        assignedSpecialist: getUserId(user),
        isDeleted: false,
      }),
      Appointment.exists({
        patientId: patient._id,
        specialistId: getUserId(user),
        isDeleted: false,
      }),
    ]);
    if (assignedRef || assignedAppt) {
      return { allowed: true, isBreakGlass: false };
    }
  }

  // Navigator assigned to patient navigation
  if (user.role === 'navigator') {
    return { allowed: true, isBreakGlass: false };
  }

  // Check Break-Glass Emergency Access
  const isBreakGlass =
    breakGlassHeader === 'true' ||
    breakGlassHeader === true ||
    breakGlassHeader === '1';
  const breakGlassReason = (breakGlassReasonHeader || '').trim();

  if (isBreakGlass && breakGlassReason.length >= 5) {
    // Log Break-Glass audit entry
    await recordAuditEntry({
      actorId: getUserId(user),
      actorRole: user.role,
      action: 'BREAK_GLASS_ACCESS',
      entityType: 'Patient',
      resourceType: 'Patient',
      entityId: patient._id,
      patientId: patient._id,
      ipAddress,
      userAgent,
      isBreakGlass: true,
      breakGlassReason,
      metadata: {
        reason: breakGlassReason,
        accessedAt: new Date(),
      },
    });

    return { allowed: true, isBreakGlass: true, breakGlassReason };
  }

  // Unauthorized access attempt: Log and block with 403
  await recordAuditEntry({
    actorId: getUserId(user),
    actorRole: user.role,
    action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
    entityType: 'Patient',
    resourceType: 'Patient',
    entityId: patient._id,
    patientId: patient._id,
    ipAddress,
    userAgent,
    isBreakGlass: false,
    metadata: {
      attemptedAt: new Date(),
      reason: 'No direct clinician assignment and break-glass reason absent.',
    },
  });

  throw ApiError.forbidden(
    'BREAK_GLASS_REASON_REQUIRED',
    'You are not assigned to this patient. Cross-facility emergency access requires break-glass with a mandatory clinical reason.',
    'ఈ రోగికి మీరు కేటాయించబడలేదు. అత్యవసర యాక్సెస్ కోసం బ్రేక్-గ్లాస్ కారణం తప్పనిసరి.'
  );
};

/**
 * Filter timeline event data based on user role
 */
export const filterEventByRole = (event, role) => {
  if (['mo', 'specialist', 'admin'].includes(role)) {
    return event;
  }

  // Clone to avoid mutating original
  const filtered = { ...event };

  if (role === 'patient') {
    // Patients see clear findings and appointments; internal HMAC signatures and debug metadata sanitized
    if (filtered.data) {
      const sanitizedData = { ...filtered.data };
      delete sanitizedData.signatureHash;
      delete sanitizedData.fileKey;
      delete sanitizedData.storageKey;
      delete sanitizedData.tokenVersion;
      filtered.data = sanitizedData;
    }
  } else if (role === 'vhw') {
    // VHW sees community-actionable items; internal pathology technical details simplified
    if (filtered.eventType === 'investigation' && filtered.data?.report) {
      filtered.data = {
        type: filtered.data.type,
        status: filtered.data.status,
        hasReport: !!filtered.data.report,
        logisticsSummary: filtered.data.report.logisticsSummary || 'Report uploaded',
      };
    }
  }

  return filtered;
};

/**
 * Aggregates complete longitudinal timeline for a patient
 */
export const getPatientTimeline = async ({
  patientId,
  user,
  sort = 'asc',
  breakGlassHeader,
  breakGlassReasonHeader,
  ipAddress,
  userAgent,
}) => {
  const patient = await Patient.findById(patientId);
  if (!patient || patient.isDeleted) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  // Verify access & break-glass policy
  const accessResult = await verifyPatientAccess({
    patient,
    user,
    breakGlassHeader,
    breakGlassReasonHeader,
    ipAddress,
    userAgent,
  });

  // Log routine read access if not break-glass (break-glass already logged above)
  if (!accessResult.isBreakGlass) {
    await recordAuditEntry({
      actorId: getUserId(user),
      actorRole: user.role,
      action: 'PATIENT_TIMELINE_READ',
      entityType: 'Patient',
      resourceType: 'Patient',
      entityId: patient._id,
      patientId: patient._id,
      ipAddress,
      userAgent,
      metadata: { readAt: new Date() },
    });
  }

  // Concurrent aggregation across all operational models
  const [
    consents,
    screenings,
    aiResults,
    clinicalReviews,
    appointments,
    consultationOutcomes,
    referrals,
    investigations,
    clinicalConclusions,
    treatmentLinkages,
  ] = await Promise.all([
    Consent.find({ patientId: patient._id }).sort({ timestamp: 1 }).lean(),
    Screening.find({ patientId: patient._id, isDeleted: false })
      .populate('vhwId', 'fullName role')
      .lean(),
    AIResult.find({
      screeningId: {
        $in: (await Screening.find({ patientId: patient._id }).distinct('_id')),
      },
    }).lean(),
    ClinicalReview.find({ patientId: patient._id, isDeleted: false })
      .populate('reviewerId', 'fullName role phcId')
      .lean(),
    Appointment.find({ patientId: patient._id, isDeleted: false })
      .populate('specialistId', 'fullName specialty')
      .lean(),
    ConsultationOutcome.find({ patientId: patient._id }).lean(),
    Referral.find({ patientId: patient._id, isDeleted: false })
      .populate('designatedHospital', 'name type')
      .populate('assignedSpecialist', 'fullName specialty')
      .lean(),
    Investigation.find({ patientId: patient._id, isDeleted: false })
      .populate('orderedBy', 'fullName role')
      .populate('facility', 'name type')
      .lean(),
    ClinicalConclusion.find({ patientId: patient._id, isDeleted: false })
      .populate('signedBy', 'fullName role specialty')
      .lean(),
    TreatmentLinkage.find({ patientId: patient._id, isDeleted: false })
      .populate('facility', 'name type district')
      .lean(),
  ]);

  const timelineEvents = [];

  // 1. Registration Event
  timelineEvents.push({
    eventId: `reg-${patient._id}`,
    eventType: 'registration',
    timestamp: patient.createdAt,
    title: 'Patient Registered',
    titleTe: 'రోగి నమోదు చేయబడింది',
    summary: `Registered with ID ${patient.patientCode || patient.uniquePatientId}`,
    actor: { id: patient.registeredBy, role: 'staff' },
    data: {
      patientCode: patient.patientCode,
      approxAgeYears: patient.approxAgeYears,
      sex: patient.sex,
      village: patient.address?.village,
      mandal: patient.address?.mandal,
    },
  });

  // 2. Consent Events
  for (const c of consents) {
    timelineEvents.push({
      eventId: `consent-${c._id}`,
      eventType: 'consent',
      timestamp: c.timestamp,
      title: `Consent ${c.status === 'active' ? 'Granted' : 'Withdrawn'} (${c.purpose})`,
      titleTe: `సమ్మతి ${c.status === 'active' ? 'ఇవ్వబడింది' : 'ఉపసంహరించబడింది'}`,
      summary: `Consent for ${c.purpose} (v${c.version}) in ${c.language}`,
      actor: { id: c.givenBy, role: 'patient' },
      data: {
        purpose: c.purpose,
        status: c.status,
        version: c.version,
        language: c.language,
      },
    });
  }

  // 3. Screening Events
  for (const s of screenings) {
    timelineEvents.push({
      eventId: `screening-${s._id}`,
      eventType: 'screening',
      timestamp: s.createdAt,
      title: `Oral Screening Performed (${s.status})`,
      titleTe: `నోటి స్క్రీనింగ్ నిర్వహించబడింది`,
      summary: `Screening recorded by VHW ${s.vhwId?.fullName || ''}`,
      actor: { id: s.vhwId?._id || s.vhwId, name: s.vhwId?.fullName, role: 'vhw' },
      data: {
        status: s.status,
        symptoms: s.symptomsSnapshot,
        exposures: s.exposureSnapshot,
      },
    });
  }

  // 4. AI Inference Events
  for (const ai of aiResults) {
    timelineEvents.push({
      eventId: `ai-${ai._id}`,
      eventType: 'ai_inference',
      timestamp: ai.timestamp || ai.createdAt,
      title: `AI Advisory Analysis: ${ai.state}`,
      titleTe: `AI సలహా విశ్లేషణ`,
      summary: `Analyzed by ${ai.modelName} v${ai.modelVersion} (${ai.permittedUse})`,
      actor: { id: 'AI_SERVICE', name: ai.provider, role: 'ai' },
      data: {
        state: ai.state,
        findings: ai.structuredFindings,
        disclaimer: ai.disclaimer,
        confidence: ai.confidence,
      },
    });
  }

  // 5. Clinical Reviews (Signed MO Notes)
  for (const cr of clinicalReviews) {
    timelineEvents.push({
      eventId: `review-${cr._id}`,
      eventType: 'clinical_review',
      timestamp: cr.signedAt || cr.createdAt,
      title: `MO Clinical Review: ${cr.decision}`,
      titleTe: `వైద్యాధికారి క్లినికల్ సమీక్ష`,
      summary: cr.clinicalFindings || cr.notes,
      actor: { id: cr.reviewerId?._id || cr.reviewerId, name: cr.reviewerId?.fullName, role: 'mo' },
      data: {
        decision: cr.decision,
        action: cr.action,
        version: cr.version,
        isAmended: cr.isAmended,
        signatureHash: cr.signatureHash,
      },
    });
  }

  // 6. Consultations & Telemedicine Appointments
  for (const a of appointments) {
    timelineEvents.push({
      eventId: `appt-${a._id}`,
      eventType: 'appointment',
      timestamp: a.scheduledStart,
      title: `Specialist Consultation (${a.type.toUpperCase()}) - ${a.status}`,
      titleTe: `నిపుణుల సంప్రదింపు`,
      summary: `Specialist: ${a.specialistId?.fullName || 'Assigned Specialist'} (${a.specialistId?.specialty || ''})`,
      actor: { id: a.specialistId?._id || a.specialistId, name: a.specialistId?.fullName, role: 'specialist' },
      data: {
        type: a.type,
        status: a.status,
        scheduledStart: a.scheduledStart,
        scheduledEnd: a.scheduledEnd,
      },
    });
  }

  // 7. Consultation Outcomes
  for (const co of consultationOutcomes) {
    timelineEvents.push({
      eventId: `outcome-${co._id}`,
      eventType: 'consultation_outcome',
      timestamp: co.recordedAt || co.createdAt,
      title: `Telemedicine Outcome: ${co.outcome}`,
      titleTe: `టెలిమెడిసిన్ ముగింపు`,
      summary: co.notes,
      actor: { id: co.specialistId, role: 'specialist' },
      data: {
        outcome: co.outcome,
        nextAction: co.nextAction,
        provisionalDiagnosis: co.provisionalDiagnosis,
      },
    });
  }

  // 8. Referrals & Missed Visits
  for (const r of referrals) {
    timelineEvents.push({
      eventId: `ref-${r._id}`,
      eventType: 'referral',
      timestamp: r.createdAt,
      title: `Referral Created (${r.priority.toUpperCase()}) [${r.status}]`,
      titleTe: `రెఫరల్ సృష్టించబడింది`,
      summary: `Hospital: ${r.designatedHospital?.name || 'Assigned Hospital'}, Reason: ${r.reason}`,
      actor: { id: r.referredBy, role: 'clinician' },
      data: {
        referralCode: r.referralCode,
        priority: r.priority,
        status: r.status,
        isEscalated: r.isEscalated,
        escalationLevel: r.escalationLevel,
        rescheduleCount: r.rescheduleCount,
      },
    });

    // Extract missed visits from status history
    if (r.statusHistory) {
      for (const h of r.statusHistory) {
        if (h.status === 'missed') {
          timelineEvents.push({
            eventId: `missed-${r._id}-${new Date(h.at).getTime()}`,
            eventType: 'missed_visit',
            timestamp: h.at,
            title: `Missed Referral Appointment`,
            titleTe: `తప్పిపోయిన అపాయింట్‌మెంట్`,
            summary: `Patient did not attend scheduled visit. Escalated to navigation.`,
            actor: { id: h.by, role: 'staff' },
            data: {
              referralId: r._id,
              referralCode: r.referralCode,
              note: h.note,
            },
          });
        }
      }
    }
  }

  // 9. Investigations & Diagnostic Reports
  for (const inv of investigations) {
    timelineEvents.push({
      eventId: `inv-${inv._id}`,
      eventType: 'investigation',
      timestamp: inv.stageTimestamps?.advisedAt || inv.createdAt,
      title: `Diagnostic Investigation: ${inv.type.toUpperCase()} [${inv.status}]`,
      titleTe: `రోగనిర్ధారణ పరిశోధన`,
      summary: `Indication: ${inv.clinicalIndication || ''}`,
      actor: { id: inv.orderedBy?._id || inv.orderedBy, name: inv.orderedBy?.fullName, role: 'clinician' },
      data: {
        type: inv.type,
        status: inv.status,
        facility: inv.facility?.name,
        stageTimestamps: inv.stageTimestamps,
        report: inv.report
          ? {
              fileName: inv.report.fileName,
              mime: inv.report.mime,
              sha256: inv.report.sha256,
              receivedAt: inv.report.receivedAt,
              logisticsSummary: inv.report.logisticsSummary,
            }
          : null,
        clinicianReview: inv.clinicianReview,
      },
    });
  }

  // 10. Clinical Conclusions
  for (const cc of clinicalConclusions) {
    timelineEvents.push({
      eventId: `conclusion-${cc._id}`,
      eventType: 'clinical_conclusion',
      timestamp: cc.signedAt || cc.createdAt,
      title: `Clinical Conclusion: ${cc.category.replace(/_/g, ' ').toUpperCase()}`,
      titleTe: `క్లినికల్ ముగింపు`,
      summary: cc.clinicalFindings,
      actor: { id: cc.signedBy?._id || cc.signedBy, name: cc.signedBy?.fullName, role: cc.signedByRole },
      data: {
        category: cc.category,
        anatomicalSite: cc.anatomicalSite,
        clinicalFindings: cc.clinicalFindings,
        staging: cc.staging,
        pathologyReportRef: cc.pathologyReportRef,
        signatureHash: cc.signatureHash,
      },
    });
  }

  // 11. Treatment Linkages
  for (const tl of treatmentLinkages) {
    timelineEvents.push({
      eventId: `treatment-${tl._id}`,
      eventType: 'treatment',
      timestamp: tl.initiationDate,
      title: `Cancer Treatment: ${tl.treatmentType.toUpperCase()} [${tl.status}]`,
      titleTe: `క్యాన్సర్ చికిత్స`,
      summary: `Facility: ${tl.facility?.name}, Oncologist: ${tl.treatingOncologist || 'Oncology Team'}`,
      actor: { id: 'FACILITY_ONCO', role: 'specialist' },
      data: {
        treatmentType: tl.treatmentType,
        status: tl.status,
        initiationDate: tl.initiationDate,
        completionDate: tl.completionDate,
        financialScheme: tl.financialScheme,
        regimenDetails: tl.regimenDetails,
      },
    });
  }

  // Sort events chronologically
  timelineEvents.sort((a, b) => {
    const timeA = new Date(a.timestamp).getTime();
    const timeB = new Date(b.timestamp).getTime();
    return sort === 'desc' ? timeB - timeA : timeA - timeB;
  });

  // Apply role-based filtering
  const filteredEvents = timelineEvents.map((evt) => filterEventByRole(evt, user.role));

  return {
    patientId: patient._id,
    patientCode: patient.patientCode,
    totalEvents: filteredEvents.length,
    events: filteredEvents,
  };
};
