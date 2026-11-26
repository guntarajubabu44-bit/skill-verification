import * as patientService from '../services/patientService.js';
import * as timelineService from '../services/timelineService.js';
import * as auditService from '../services/auditService.js';
import { Patient } from '../models/Patient.js';
import { Consent } from '../models/Consent.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';

export const registerPatientHandler = async (req, res, next) => {
  try {
    const { bypassDuplicateCheck, ...patientData } = req.body;
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];

    const patient = await patientService.registerPatient(patientData, req.user, {
      bypassDuplicateCheck,
      ipAddress,
      userAgent,
    });

    return sendSuccess(res, { patient }, 201);
  } catch (error) {
    next(error);
  }
};

export const checkDuplicatesHandler = async (req, res, next) => {
  try {
    const result = await patientService.findDuplicateCandidates(req.body);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const getPatientByIdHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    let patient;

    // Support lookup by MongoDB ObjectId or unique patientCode
    if (id.startsWith('AD-')) {
      patient = await Patient.findOne({ patientCode: id, isDeleted: false });
    } else {
      patient = await Patient.findOne({ _id: id, isDeleted: false });
    }

    if (!patient) {
      throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
    }

    // Access control & Break-Glass Gate
    const breakGlassHeader = req.headers['x-break-glass'] || req.query.breakGlass;
    const breakGlassReasonHeader = req.headers['x-break-glass-reason'] || req.query.breakGlassReason;

    const accessResult = await timelineService.verifyPatientAccess({
      patient,
      user: req.user,
      breakGlassHeader,
      breakGlassReasonHeader,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    // Log routine read access if not break-glass (break-glass already logged inside verifyPatientAccess)
    if (!accessResult.isBreakGlass) {
      await auditService.recordAuditEntry({
        actorId: req.user?._id || req.user?.userId,
        actorRole: req.user?.role || 'staff',
        action: 'PATIENT_RECORD_READ',
        entityType: 'Patient',
        resourceType: 'Patient',
        entityId: patient._id,
        patientId: patient._id,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        metadata: { readAt: new Date() },
      });
    }

    // Fetch active consent status
    const hasActiveExamConsent = await Consent.hasActiveConsent(patient._id, 'examination');
    const hasActiveImagingConsent = await Consent.hasActiveConsent(patient._id, 'imaging');

    return sendSuccess(res, {
      patient,
      activeConsent: {
        examination: hasActiveExamConsent,
        imaging: hasActiveImagingConsent,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPatientTimelineHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const sort = req.query.sort || 'asc';
    const breakGlassHeader = req.headers['x-break-glass'] || req.query.breakGlass;
    const breakGlassReasonHeader = req.headers['x-break-glass-reason'] || req.query.breakGlassReason;

    const timeline = await timelineService.getPatientTimeline({
      patientId: id,
      user: req.user,
      sort,
      breakGlassHeader,
      breakGlassReasonHeader,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    return sendSuccess(res, timeline, 200);
  } catch (error) {
    next(error);
  }
};

export const getPatientVersionsHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const versions = await auditService.getPatientVersionHistory(id);
    return sendSuccess(res, { patientId: id, versions }, 200);
  } catch (error) {
    next(error);
  }
};

export const updatePatientHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const ipAddress = req.ip;
    const userAgent = req.headers['user-agent'];

    const updated = await patientService.updatePatient(id, req.body, req.user, {
      ipAddress,
      userAgent,
    });

    return sendSuccess(res, { patient: updated });
  } catch (error) {
    next(error);
  }
};

export const recordConsentHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const consent = await patientService.recordConsent(id, req.body, req.user);
    return sendSuccess(res, { consent }, 201);
  } catch (error) {
    next(error);
  }
};

export const withdrawConsentHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { purpose, reason } = req.body;
    const withdrawal = await patientService.withdrawConsent(id, purpose, reason, req.user);
    return sendSuccess(res, { withdrawal });
  } catch (error) {
    next(error);
  }
};

export const getPatientQrHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const qrResult = await patientService.generatePatientQrCode(id);
    return sendSuccess(res, qrResult);
  } catch (error) {
    next(error);
  }
};

export const uploadReportHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const report = await patientService.uploadPatientReport(id, req.body, req.user);
    return sendSuccess(res, { report }, 201);
  } catch (error) {
    next(error);
  }
};

export const toggleReportSharingHandler = async (req, res, next) => {
  try {
    const { id, reportId } = req.params;
    const { sharedWithDoctor } = req.body;
    const report = await patientService.toggleReportSharing(id, reportId, sharedWithDoctor, req.user);
    return sendSuccess(res, { report });
  } catch (error) {
    next(error);
  }
};

export const getPatientReportsHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const reports = await patientService.getPatientReports(id, req.user.role);
    return sendSuccess(res, { reports });
  } catch (error) {
    next(error);
  }
};

