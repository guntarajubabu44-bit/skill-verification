import * as investigationService from '../services/investigationService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { Investigation } from '../models/Investigation.js';
import { ClinicalConclusion } from '../models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../models/TreatmentLinkage.js';
import { ApiError } from '../utils/apiError.js';

export const orderInvestigationHandler = async (req, res, next) => {
  try {
    const investigation = await investigationService.orderInvestigation({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, investigation, 201);
  } catch (error) {
    next(error);
  }
};

export const updateInvestigationStatusHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const investigation = await investigationService.updateInvestigationStatus({
      investigationId: id,
      targetStatus: req.body.targetStatus,
      notes: req.body.notes,
      user: req.user,
    });
    return sendSuccess(res, investigation, 200);
  } catch (error) {
    next(error);
  }
};

export const uploadInvestigationReportHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!req.file && !req.body.fileBase64) {
      throw ApiError.badRequest('FILE_REQUIRED', 'Report file is required for upload.');
    }

    const fileBuffer = req.file
      ? req.file.buffer
      : Buffer.from(req.body.fileBase64, 'base64');
    const fileName = req.file ? req.file.originalname : req.body.fileName || 'report.pdf';
    const mime = req.file ? req.file.mimetype : req.body.mime || 'application/pdf';

    const investigation = await investigationService.uploadInvestigationReport({
      investigationId: id,
      fileBuffer,
      fileName,
      mime,
      logisticsSummary: req.body.logisticsSummary || req.body.summaryText || '',
      user: req.user,
    });

    return sendSuccess(res, investigation, 200);
  } catch (error) {
    next(error);
  }
};

export const reviewInvestigationHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const investigation = await investigationService.reviewInvestigationReport({
      investigationId: id,
      clinicalFindings: req.body.clinicalFindings,
      decision: req.body.decision,
      nextAction: req.body.nextAction,
      user: req.user,
    });
    return sendSuccess(res, investigation, 200);
  } catch (error) {
    next(error);
  }
};

export const createClinicalConclusionHandler = async (req, res, next) => {
  try {
    const conclusion = await investigationService.createClinicalConclusion({
      ...req.body,
      user: req.user,
      source: req.body.source || 'clinician',
    });
    return sendSuccess(res, conclusion, 201);
  } catch (error) {
    next(error);
  }
};

export const createTreatmentLinkageHandler = async (req, res, next) => {
  try {
    const linkage = await investigationService.createTreatmentLinkage({
      ...req.body,
      user: req.user,
    });
    return sendSuccess(res, linkage, 201);
  } catch (error) {
    next(error);
  }
};

export const updateTreatmentStatusHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const linkage = await investigationService.updateTreatmentStatus({
      linkageId: id,
      status: req.body.status,
      completionDate: req.body.completionDate,
      notes: req.body.notes,
      user: req.user,
    });
    return sendSuccess(res, linkage, 200);
  } catch (error) {
    next(error);
  }
};

export const getInvestigationByIdHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const investigation = await Investigation.findById(id)
      .populate('patientId')
      .populate('orderedBy', 'fullName role')
      .populate('facility', 'name type district');
    if (!investigation || investigation.isDeleted) {
      throw ApiError.notFound('INVESTIGATION_NOT_FOUND', 'Investigation not found.');
    }
    return sendSuccess(res, investigation, 200);
  } catch (error) {
    next(error);
  }
};

export const listPatientInvestigationsHandler = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const investigations = await Investigation.find({ patientId, isDeleted: false })
      .sort({ createdAt: -1 })
      .populate('orderedBy', 'fullName role')
      .populate('facility', 'name type');
    return sendSuccess(res, investigations, 200);
  } catch (error) {
    next(error);
  }
};

export const listPatientConclusionsHandler = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const conclusions = await ClinicalConclusion.find({ patientId, isDeleted: false })
      .sort({ signedAt: -1 })
      .populate('signedBy', 'fullName role specialty');
    return sendSuccess(res, conclusions, 200);
  } catch (error) {
    next(error);
  }
};

export const listPatientTreatmentsHandler = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const treatments = await TreatmentLinkage.find({ patientId, isDeleted: false })
      .sort({ initiationDate: -1 })
      .populate('facility', 'name type district');
    return sendSuccess(res, treatments, 200);
  } catch (error) {
    next(error);
  }
};
