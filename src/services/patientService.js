import QRCode from 'qrcode';
import { Patient } from '../models/Patient.js';
import { Consent } from '../models/Consent.js';
import { ApiError } from '../utils/apiError.js';
import { encrypt, hashData } from '../utils/cryptoUtils.js';
import { createAuditEntry } from './auditService.js';

// Levenshtein string distance helper
export const levenshteinDistance = (a = '', b = '') => {
  const s1 = a.toLowerCase().trim();
  const s2 = b.toLowerCase().trim();
  const matrix = Array.from({ length: s2.length + 1 }, () => []);

  for (let i = 0; i <= s2.length; i++) matrix[i][0] = i;
  for (let j = 0; j <= s1.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= s2.length; i++) {
    for (let j = 1; j <= s1.length; j++) {
      if (s2.charAt(i - 1) === s1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }
  return matrix[s2.length][s1.length];
};

export const normalizeName = (name = '') => {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim()
    .replace(/\s+/g, ' ');
};

const MANDAL_CODES = {
  madugula: 'GMD',
  paderu: 'PDR',
  chintapalli: 'CPL',
  hukumpeta: 'HKP',
  dumbriguda: 'DBG',
  aruku: 'ARK',
  ananthagiri: 'ANG',
};

export const generatePatientCode = async (mandal = 'MDL') => {
  const lowerMandal = (mandal || '').toLowerCase();
  let code = 'GMD';

  for (const [key, val] of Object.entries(MANDAL_CODES)) {
    if (lowerMandal.includes(key)) {
      code = val;
      break;
    }
  }

  if (code === 'GMD' && !lowerMandal.includes('madugula')) {
    code = mandal.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 3) || 'GMD';
  }

  const count = await Patient.countDocuments();
  const seq = String(count + 1).padStart(6, '0');
  return `AD-${code}-${seq}`;
};

/**
 * Duplicate detection engine:
 * 1. Checks exact phone hash match
 * 2. Checks same village + similar age (+/- 2 yrs) + fuzzy name match
 */
export const findDuplicateCandidates = async ({ name, approxAgeYears, village, phone }) => {
  const candidates = [];
  const normalized = normalizeName(name);

  // 1. Phone Match
  if (phone) {
    const phoneHash = hashData(phone.replace(/\D/g, ''));
    const phoneMatches = await Patient.find({
      'contact.phoneHash': phoneHash,
      isDeleted: false,
    }).select('patientCode name approxAgeYears address');

    for (const match of phoneMatches) {
      candidates.push({
        patient: match,
        matchReason: 'PHONE_MATCH',
        confidence: 'HIGH',
      });
    }
  }

  // 2. Demographic Fuzzy Match (Same Village + Age +/- 2 years)
  if (village && approxAgeYears !== undefined) {
    const ageMin = Math.max(0, approxAgeYears - 2);
    const ageMax = approxAgeYears + 2;

    const villageCandidates = await Patient.find({
      'address.village': { $regex: new RegExp(`^${village.trim()}$`, 'i') },
      approxAgeYears: { $gte: ageMin, $lte: ageMax },
      isDeleted: false,
    }).select('patientCode name nameNormalized approxAgeYears address');

    for (const candidate of villageCandidates) {
      // Don't duplicate if already matched by phone
      if (candidates.some((c) => c.patient._id.toString() === candidate._id.toString())) {
        continue;
      }

      const dist = levenshteinDistance(normalized, candidate.nameNormalized);
      const isSub = normalized.includes(candidate.nameNormalized) || candidate.nameNormalized.includes(normalized);

      if (dist <= 2 || isSub) {
        candidates.push({
          patient: candidate,
          matchReason: dist === 0 ? 'EXACT_DEMOGRAPHIC_MATCH' : 'FUZZY_NAME_AND_DEMOGRAPHIC_MATCH',
          confidence: dist === 0 ? 'HIGH' : 'MEDIUM',
          editDistance: dist,
        });
      }
    }
  }

  return {
    hasDuplicates: candidates.length > 0,
    candidates,
  };
};

export const registerPatient = async (data, registeredByUser, options = {}) => {
  const { bypassDuplicateCheck = false, ipAddress, userAgent } = options;

  // Run duplicate check unless explicitly bypassed
  if (!bypassDuplicateCheck) {
    const duplicateResult = await findDuplicateCandidates({
      name: data.name,
      approxAgeYears: data.approxAgeYears,
      village: data.address?.village,
      phone: data.phone,
    });

    if (duplicateResult.hasDuplicates) {
      throw ApiError.conflict(
        'DUPLICATE_PATIENT_CANDIDATE',
        'Potential duplicate patient records found. Please review candidates or pass bypassDuplicateCheck.',
        'సారూప్య రోగి రికార్డులు కనుగొనబడ్డాయి. దయచేసి పరిశీలించండి లేదా నిర్ధారించండి.'
      );
    }
  }

  const patientCode = data.patientCode || (await generatePatientCode(data.address?.mandal));
  const nameNormalized = normalizeName(data.name);

  // Securely process phone: encrypt raw string, extract last 4, hash for duplicate matching
  let contact = {};
  if (data.phone) {
    const cleanPhone = data.phone.replace(/\D/g, '');
    contact = {
      phoneEnc: encrypt(cleanPhone),
      phoneLast4: cleanPhone.slice(-4),
      phoneHash: hashData(cleanPhone),
    };
  }

  const patient = await Patient.create({
    patientCode,
    name: data.name,
    nameNormalized,
    dob: data.dob,
    approxAgeYears: data.approxAgeYears,
    sex: data.sex,
    contact,
    address: data.address,
    exposures: data.exposures || [],
    symptoms: data.symptoms || [],
    previousHistory: data.previousHistory || {},
    abhaId: data.abhaId, // Optional; Aadhaar is NOT required
    registeredBy: registeredByUser._id,
    isSynthetic: true,
    version: 1,
  });

  // Automatically record initial examination consent if supplied
  if (data.consent) {
    await Consent.create({
      patientId: patient._id,
      purpose: data.consent.purpose || 'examination',
      status: 'granted',
      language: data.consent.language || 'te',
      version: data.consent.version || '1.0',
      givenBy: data.consent.givenBy || 'patient',
      guardianName: data.consent.guardianName,
      capturedBy: registeredByUser._id,
      timestamp: new Date(),
    });
  }

  // Audit log entry
  await createAuditEntry({
    actorId: registeredByUser._id,
    actorRole: registeredByUser.role,
    action: 'PATIENT_REGISTERED',
    resourceType: 'Patient',
    resourceId: patient._id,
    patientId: patient._id,
    afterState: {
      patientCode: patient.patientCode,
      village: patient.address.village,
      registeredBy: registeredByUser._id.toString(),
    },
    version: 1,
    ipAddress,
    userAgent,
  });

  return patient;
};

export const updatePatient = async (patientId, updates, updatedByUser, options = {}) => {
  const patient = await Patient.findOne({ _id: patientId, isDeleted: false });
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
  }

  const beforeState = patient.toObject();

  if (updates.name) {
    patient.name = updates.name;
    patient.nameNormalized = normalizeName(updates.name);
  }
  if (updates.approxAgeYears !== undefined) patient.approxAgeYears = updates.approxAgeYears;
  if (updates.sex) patient.sex = updates.sex;
  if (updates.address) patient.address = { ...patient.address.toObject(), ...updates.address };
  if (updates.exposures) patient.exposures = updates.exposures;
  if (updates.symptoms) patient.symptoms = updates.symptoms;
  if (updates.previousHistory) patient.previousHistory = updates.previousHistory;
  if (updates.abhaId !== undefined) patient.abhaId = updates.abhaId;

  // Bump version on write
  patient.version = (patient.version || 1) + 1;
  await patient.save();

  const afterState = patient.toObject();

  // Audit Log Entry
  await createAuditEntry({
    actorId: updatedByUser._id,
    actorRole: updatedByUser.role,
    action: 'PATIENT_UPDATED',
    resourceType: 'Patient',
    resourceId: patient._id,
    patientId: patient._id,
    beforeState,
    afterState,
    version: patient.version,
    ipAddress: options.ipAddress,
    userAgent: options.userAgent,
  });

  return patient;
};

export const recordConsent = async (patientId, consentData, user) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
  }

  const consent = await Consent.create({
    patientId: patient._id,
    purpose: consentData.purpose,
    status: consentData.status || 'granted',
    language: consentData.language || 'te',
    version: consentData.version || '1.0',
    givenBy: consentData.givenBy || 'patient',
    guardianName: consentData.guardianName,
    capturedBy: user._id,
    timestamp: new Date(),
  });

  await createAuditEntry({
    actorId: user._id,
    actorRole: user.role,
    action: 'CONSENT_RECORDED',
    resourceType: 'Consent',
    resourceId: consent._id,
    patientId: patient._id,
    afterState: { purpose: consent.purpose, status: consent.status },
    version: 1,
  });

  return consent;
};

export const withdrawConsent = async (patientId, purpose, reason, user) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
  }

  const withdrawal = await Consent.create({
    patientId: patient._id,
    purpose,
    status: 'withdrawn',
    capturedBy: user._id,
    withdrawnAt: new Date(),
    withdrawalReason: reason,
  });

  await createAuditEntry({
    actorId: user._id,
    actorRole: user.role,
    action: 'CONSENT_WITHDRAWN',
    resourceType: 'Consent',
    resourceId: withdrawal._id,
    patientId: patient._id,
    afterState: { purpose, status: 'withdrawn', reason },
    version: 1,
  });

  return withdrawal;
};

/**
 * QR Code Generator:
 * Encodes ONLY the patientCode identifier (e.g. "AD-GMD-000001").
 * STRICT RULE: ZERO PII (no name, phone, age, symptoms, or location).
 */
export const generatePatientQrCode = async (patientId) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.', 'రోగి రికార్డు కనుగొనబడలేదు.');
  }

  // Pure identifier payload only
  const qrPayload = JSON.stringify({ patientCode: patient.patientCode });
  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    errorCorrectionLevel: 'M',
    margin: 2,
    scale: 6,
  });

  return {
    patientCode: patient.patientCode,
    qrDataUrl,
    payloadEncoded: qrPayload,
  };
};

export const uploadPatientReport = async (patientId, reportData, user) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const newReport = {
    reportType: reportData.reportType || 'biopsy_report',
    title: reportData.title || 'Diagnostic Medical Report',
    fileUrl: reportData.fileUrl || '/reports/biopsy_pathology_report.pdf',
    notes: reportData.notes || '',
    sharedWithDoctor: reportData.sharedWithDoctor !== false,
    uploadedAt: new Date(),
  };

  if (!patient.uploadedReports) {
    patient.uploadedReports = [];
  }
  patient.uploadedReports.push(newReport);
  await patient.save();

  return patient.uploadedReports[patient.uploadedReports.length - 1];
};

export const toggleReportSharing = async (patientId, reportId, sharedWithDoctor, user) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const report = patient.uploadedReports?.id(reportId);
  if (!report) {
    throw ApiError.notFound('REPORT_NOT_FOUND', 'Report record not found.');
  }

  report.sharedWithDoctor = sharedWithDoctor;
  await patient.save();

  return report;
};

export const getPatientReports = async (patientId, userRole) => {
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw ApiError.notFound('PATIENT_NOT_FOUND', 'Patient record not found.');
  }

  const reports = patient.uploadedReports || [];
  // Doctors only see reports where sharedWithDoctor === true
  if (['mo', 'doctor', 'specialist'].includes(userRole)) {
    return reports.filter((r) => r.sharedWithDoctor === true);
  }

  return reports;
};

