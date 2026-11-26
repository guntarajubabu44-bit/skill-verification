/**
 * AAROGYA DRISHTI - Comprehensive Synthetic Seed Script
 * Target Region: ITDA Paderu, Alluri Sitharama Raju District, Andhra Pradesh.
 *
 * Seeds:
 * 1. 8 Evaluator Test Accounts covering every role with documented credentials (Pass@12345)
 * 2. 2 Healthcare Facilities (PHC G. Madugula & KGH Regional Cancer Centre)
 * 3. 46-year-old tribal patient from G. Madugula with persistent white cheek patch & tobacco-chewing history
 * 4. Verifiable Informed Consent (Examination + Imaging)
 * 5. Complete Screening with 3 anatomical oral images passing quality gate
 * 6. AI Inference Result (SUSPICIOUS_FOR_CLINICAL_REVIEW with disclaimer)
 * 7. Signed Clinical Review by PHC Medical Officer
 * 8. Specialist Availability Slot & Booked Telemedicine Appointment
 * 9. Specialist Teleconsultation Outcome
 * 10. Urgent Referral with status lifecycle
 * 11. Diagnostic Biopsy Investigation with simulated pathology report
 * 12. Clinician-confirmed Clinical Conclusion (Category: Precancer)
 * 13. Treatment Linkage initiated at Tertiary Cancer Center
 * 14. Navigator Follow-up Task & Transport Support
 *
 * ALL SEED DATA IS SYNTHETIC - NOT FOR CLINICAL USE.
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { env } from '../src/config/env.js';
import { logger } from '../src/utils/logger.js';
import { encrypt, hashData } from '../src/utils/cryptoUtils.js';

// Models
import { User } from '../src/models/User.js';
import { Facility } from '../src/models/Facility.js';
import { Specialty } from '../src/models/Specialty.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { Screening } from '../src/models/Screening.js';
import { ImageMeta } from '../src/models/ImageMeta.js';
import { AIResult } from '../src/models/AIResult.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { Slot } from '../src/models/Slot.js';
import { Appointment } from '../src/models/Appointment.js';
import { ConsultationOutcome } from '../src/models/ConsultationOutcome.js';
import { Referral } from '../src/models/Referral.js';
import { Investigation } from '../src/models/Investigation.js';
import { ClinicalConclusion } from '../src/models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../src/models/TreatmentLinkage.js';
import { FollowUpTask } from '../src/models/FollowUpTask.js';
import { TransportSupport } from '../src/models/TransportSupport.js';
import { ConsultationRequest } from '../src/models/ConsultationRequest.js';

export const EVALUATOR_CREDENTIALS = [
  {
    role: 'vhw',
    email: 'vhw.paderu@aarogya.in',
    password: 'Pass@12345',
    username: 'vhw.paderu',
    fullName: 'Kumari Lakshmi (VHW/ASHA)',
    description: 'Village Health Worker / ASHA at G. Madugula Sub-Centre',
  },
  {
    role: 'mo',
    email: 'mo.gmadugula@aarogya.in',
    password: 'Pass@12345',
    username: 'mo.gmadugula',
    fullName: 'Dr. K. Srinivas, MBBS',
    description: 'Medical Officer at PHC G. Madugula',
  },
  {
    role: 'specialist',
    email: 'specialist.oncology@aarogya.in',
    password: 'Pass@12345',
    username: 'specialist.oncology',
    fullName: 'Dr. V. Ramana Rao, MCh Surgical Oncology',
    description: 'Head & Neck Surgical Oncologist at KGH Visakhapatnam',
  },
  {
    role: 'diagnostic_staff',
    email: 'diagnostics.kgh@aarogya.in',
    password: 'Pass@12345',
    username: 'diagnostics.kgh',
    fullName: 'S. Appala Naidu',
    description: 'Senior Pathology Lab Technician at KGH Vizag',
  },
  {
    role: 'navigator',
    email: 'navigator.paderu@aarogya.in',
    password: 'Pass@12345',
    username: 'navigator.paderu',
    fullName: 'M. Chittibabu',
    description: 'Tribal Patient Navigator at ITDA Paderu',
  },
  {
    role: 'district_admin',
    email: 'dmho.asr@aarogya.in',
    password: 'Pass@12345',
    username: 'dmho.asr',
    fullName: 'Dr. P. Seshagiri Rao, DM&HO',
    description: 'District Medical & Health Officer, Alluri Sitharama Raju',
  },
  {
    role: 'admin',
    email: 'admin@aarogya.in',
    password: 'Pass@12345',
    username: 'admin.director',
    fullName: 'Digital Health State Administrator',
    description: 'System Administrator & Security Officer',
  },
  {
    role: 'hospital_manager',
    email: 'manager.kgh@aarogya.in',
    password: 'Pass@12345',
    username: 'manager.kgh',
    fullName: 'Sri K. Narayana Murthy',
    description: 'Hospital Operations Manager at King George Hospital (KGH)',
  },
  {
    role: 'patient',
    email: 'patient.devudu@aarogya.in',
    password: 'Pass@12345',
    username: 'patient.devudu',
    fullName: 'Korra Devudu (Patient)',
    description: '46yo tribal farmer from G. Madugula',
  },
];

export const seedPaderuData = async () => {
  logger.info('=== Starting AAROGYA DRISHTI ITDA Paderu Synthetic Seed ===');

  // 1. Clean previous synthetic data directly via collection to bypass immutable audit hooks
  const collectionsToClean = [
    'users',
    'facilities',
    'specialties',
    'patients',
    'referrals',
    'appointments',
    'screenings',
    'investigations',
    'treatment_linkages',
    'follow_up_tasks',
    'transport_supports',
    'slots',
    'clinical_conclusions',
    'consultation_outcomes',
    'clinical_reviews',
    'ai_results',
    'image_metas',
    'consents',
    'consultation_requests',
  ];
  for (const colName of collectionsToClean) {
    try {
      await mongoose.connection.collection(colName).deleteMany({});
    } catch {
      // collection might not exist yet
    }
  }

  const defaultPasswordHash = await bcrypt.hash('Pass@12345', 10);

  // 2. Seed Facilities
  const facilityPHC = await Facility.create({
    name: 'Primary Health Centre G. Madugula',
    code: 'PHC-GMADUGULA',
    type: 'phc',
    district: 'Alluri Sitharama Raju',
    mandal: 'G. Madugula',
    address: {
      street: 'Main Road, PHC Campus',
      city: 'G. Madugula',
      pinCode: '531027',
    },
    contactPhone: '08935-224101',
    isActive: true,
  });

  const facilityKGH = await Facility.create({
    name: 'King George Hospital Regional Cancer Centre',
    code: 'FAC-KGH-VIZAG',
    type: 'tertiary_cancer_center',
    district: 'Visakhapatnam',
    mandal: 'Maharanipeta',
    address: {
      street: 'Collector Office Road, KGH Complex',
      city: 'Visakhapatnam',
      pinCode: '530002',
    },
    contactPhone: '0891-2564891',
    isActive: true,
  });

  // 3. Seed Specialties
  const specialtyOnco = await Specialty.create({
    code: 'head_neck_onco',
    nameEn: 'Head & Neck Surgical Oncology',
    nameTe: 'తల మరియు మెడ సర్జికల్ ఆంకాలజీ',
    description: 'Diagnosis and surgical excision of oral premalignancies and carcinomas',
    isActive: true,
  });

  await Specialty.create({
    code: 'oral_pathology',
    nameEn: 'Oral & Maxillofacial Pathology',
    nameTe: 'నోటి మరియు దవడ పాథాలజీ',
    description: 'Biopsy histopathology, dysplasia grading, and immunohistochemistry',
    isActive: true,
  });

  // 4. Seed Evaluator Users
  const userMap = {};
  for (const cred of EVALUATOR_CREDENTIALS) {
    const userData = {
      username: cred.username,
      email: cred.email,
      fullName: cred.fullName,
      passwordHash: defaultPasswordHash,
      role: cred.role,
      status: 'active',
      preferredLanguage: 'te',
    };

    if (cred.role === 'mo') {
      userData.phcId = 'PHC-GMADUGULA';
      userData.facilityId = facilityPHC._id;
    } else if (cred.role === 'specialist') {
      userData.facilityId = facilityKGH._id;
      userData.specialty = 'Head & Neck Surgical Oncology';
    } else if (cred.role === 'diagnostic_staff') {
      userData.facilityId = facilityKGH._id;
    } else if (cred.role === 'hospital_manager') {
      userData.facilityId = facilityKGH._id;
    }

    const created = await User.create(userData);
    userMap[cred.role] = created;
  }

  // 5. Seed 46-year-old Patient from G. Madugula
  const rawPhone = '9491234567';
  const patient = await Patient.create({
    patientCode: 'AD-GMD-00461',
    name: 'Korra Devudu',
    nameNormalized: 'korra devudu',
    approxAgeYears: 46,
    sex: 'male',
    contact: {
      phoneEnc: encrypt(rawPhone),
      phoneLast4: '4567',
      phoneHash: hashData(rawPhone),
    },
    address: {
      district: 'Alluri Sitharama Raju',
      mandal: 'G. Madugula',
      village: 'Nurmati',
      habitation: 'Devudu Guda',
      gramPanchayat: 'Nurmati GP',
      phc: 'PHC-GMADUGULA',
    },
    exposures: [
      {
        type: 'chewing_tobacco',
        durationYears: 18,
        frequencyPerDay: 6,
        current: true,
      },
      {
        type: 'areca_nut',
        durationYears: 15,
        frequencyPerDay: 4,
        current: true,
      },
      {
        type: 'alcohol',
        durationYears: 10,
        frequencyPerDay: 2,
        current: false,
      },
    ],
    symptoms: [
      {
        type: 'white_patch',
        site: 'left buccal mucosa',
      },
      {
        type: 'pain',
        site: 'left cheek on chewing spicy food',
      },
    ],
    registeredBy: userMap.vhw._id,
    version: 1,
  });

  // Link patient to patient user account
  userMap.patient.patientId = patient._id;
  await userMap.patient.save();

  // 6. Seed Informed Consent (Bilingual, Verifiable)
  const consentExam = await Consent.create({
    patientId: patient._id,
    purpose: 'examination',
    scope: 'routine_oral_screening',
    status: 'granted',
    method: 'written_paper',
    language: 'te',
    grantedAt: new Date(Date.now() - 3600000 * 24 * 10),
    capturedBy: userMap.vhw._id,
    witnessName: 'V. Sanyasi Rao (Village Elder)',
    version: 1,
  });

  const consentImaging = await Consent.create({
    patientId: patient._id,
    purpose: 'imaging',
    scope: 'intraoral_clinical_photography',
    status: 'granted',
    method: 'written_paper',
    language: 'te',
    grantedAt: new Date(Date.now() - 3600000 * 24 * 10),
    capturedBy: userMap.vhw._id,
    witnessName: 'V. Sanyasi Rao (Village Elder)',
    version: 1,
  });

  // 7. Seed Screening Record
  const screening = await Screening.create({
    screeningId: 'SCR-GMD-00461',
    patientId: patient._id,
    capturedBy: userMap.vhw._id,
    phcId: 'PHC-GMADUGULA',
    status: 'submitted',
    riskLevel: 'high',
    notes: '46yo male with 18yr tobacco-chewing habit. Solitary 2.5x1.5 cm non-scrapable white lesion with irregular margins on left buccal mucosa. (SYNTHETIC DEMO)',
    createdAt: new Date(Date.now() - 3600000 * 24 * 9),
  });

  // 8. Seed 3 Authorized Clinical Demo Images
  const img1 = await ImageMeta.create({
    screeningId: screening._id,
    patientId: patient._id,
    siteTag: 'cheek',
    storageKey: `screening/${screening._id}/left_buccal_lesion.jpg`,
    fileMime: 'image/jpeg',
    fileSizeBytes: 245000,
    sha256: hashData(`synthetic-image-left-buccal-${screening._id}`),
    qualityAssessment: {
      blurScore: 82.4,
      isBlurry: false,
      meanLuminance: 128.5,
      isDark: false,
      glareRatio: 0.02,
      hasGlare: false,
      verdict: 'pass',
      warnings: [],
    },
    isEncrypted: false,
    uploadedBy: userMap.vhw._id,
  });

  const img2 = await ImageMeta.create({
    screeningId: screening._id,
    patientId: patient._id,
    siteTag: 'tongue',
    storageKey: `screening/${screening._id}/tongue_lateral.jpg`,
    fileMime: 'image/jpeg',
    fileSizeBytes: 218000,
    sha256: hashData(`synthetic-image-tongue-${screening._id}`),
    qualityAssessment: {
      blurScore: 78.1,
      isBlurry: false,
      meanLuminance: 135.0,
      isDark: false,
      glareRatio: 0.01,
      hasGlare: false,
      verdict: 'pass',
      warnings: [],
    },
    isEncrypted: false,
    uploadedBy: userMap.vhw._id,
  });

  const img3 = await ImageMeta.create({
    screeningId: screening._id,
    patientId: patient._id,
    siteTag: 'other',
    storageKey: `screening/${screening._id}/anterior_oral_view.jpg`,
    fileMime: 'image/jpeg',
    fileSizeBytes: 231000,
    sha256: hashData(`synthetic-image-anterior-${screening._id}`),
    qualityAssessment: {
      blurScore: 74.6,
      isBlurry: false,
      meanLuminance: 122.0,
      isDark: false,
      glareRatio: 0.03,
      hasGlare: false,
      verdict: 'pass',
      warnings: [],
    },
    isEncrypted: false,
    uploadedBy: userMap.vhw._id,
  });

  screening.images = [img1._id, img2._id, img3._id];
  await screening.save();

  // 9. Seed AI Result (Advisory Model Output)
  const aiResult = await AIResult.create({
    screeningId: screening._id,
    patientId: patient._id,
    imageIds: [img1._id, img2._id, img3._id],
    modelName: 'AarogyaDrishti-OralNet-GeminiFlash',
    modelVersion: 'v2.1-synthetic',
    provider: 'demo',
    state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
    confidence: 0.88,
    structuredFindings: {
      lesionObserved: true,
      mucosalSites: ['left buccal mucosa'],
      morphology: ['non-homogeneous leukoplakic plaque', 'fissuring', 'erythematous halo'],
      qualityGatePassed: true,
      qualityNotes: 'All 3 uploaded images passed sharpness and illumination quality gate.',
      bannedPhrasesDetected: [],
    },
    disclaimer:
      'NOT FOR CLINICAL USE. This AI assessment is purely advisory for preliminary triage and does not confirm, rule out, or stage oral cancer. Clinical diagnosis requires evaluation by a qualified Medical Officer and histopathological biopsy.',
    permittedUse: 'Academic Demonstration & Hackathon Evaluation Only',
    provenance: {
      gatewayVersion: '1.0.0',
      preQualityGateEvaluated: true,
      filterApplied: true,
    },
  });

  // 10. Seed Signed Clinical Review by PHC Medical Officer
  const clinicalReview = await ClinicalReview.create({
    screeningId: screening._id,
    patientId: patient._id,
    reviewerId: userMap.mo._id,
    phcId: 'PHC-GMADUGULA',
    action: 'agree',
    decision: 'urgent_referral',
    status: 'signed',
    clinicalFindings:
      'Detailed clinical visual examination reveals a 2.5 x 1.5 cm solitary, elevated, non-scrapable white plaque on the left buccal mucosa opposite the lower premolar region with mild induration at base. History of 18 years chronic tobacco chewing.',
    notes:
      'Clinical impression: High-risk oral leukoplakia (OPMD). Telemedicine oncology consultation booked and urgent biopsy referral issued. (SYNTHETIC DEMO - NOT FOR CLINICAL USE)',
    signedAt: new Date(Date.now() - 3600000 * 24 * 8),
    signatureHash: hashData(`mo-signature-${userMap.mo._id}-${screening._id}-urgent_referral`),
    version: 1,
  });

  // 11. Seed Specialist Availability Slot
  const slotStart = new Date(Date.now() - 3600000 * 24 * 7);
  const slotEnd = new Date(Date.now() - 3600000 * 24 * 7 + 1800000); // 30 min duration
  const slot = await Slot.create({
    specialistId: userMap.specialist._id,
    facilityId: facilityKGH._id,
    startTime: slotStart,
    endTime: slotEnd,
    status: 'booked',
  });

  // 12. Seed Referral
  const referral = await Referral.create({
    referralCode: 'REF-GMD-00461',
    patientId: patient._id,
    screeningId: screening._id,
    sourcePhc: 'PHC-GMADUGULA',
    designatedHospital: facilityKGH._id,
    referredBy: userMap.mo._id,
    assignedSpecialist: userMap.specialist._id,
    specialty: 'Head & Neck Surgical Oncology',
    priority: 'urgent',
    reason:
      'Urgent surgical oncology evaluation for non-homogeneous leukoplakic lesion with induration on left buccal mucosa. Suspected premalignant dysplasia. (SYNTHETIC DEMO)',
    status: 'assessed',
    statusHistory: [
      { status: 'created', timestamp: new Date(Date.now() - 3600000 * 24 * 8), updatedBy: userMap.mo._id },
      { status: 'accepted', timestamp: new Date(Date.now() - 3600000 * 24 * 7), updatedBy: userMap.specialist._id },
      { status: 'appointment_booked', timestamp: new Date(Date.now() - 3600000 * 24 * 7), updatedBy: userMap.specialist._id },
      { status: 'attended', timestamp: new Date(Date.now() - 3600000 * 24 * 7), updatedBy: userMap.specialist._id },
      { status: 'assessed', timestamp: new Date(Date.now() - 3600000 * 24 * 7), updatedBy: userMap.specialist._id },
    ],
  });

  // 13. Seed Telemedicine Appointment
  const appointment = await Appointment.create({
    appointmentCode: 'APT-GMD-00461',
    referralId: referral._id,
    screeningId: screening._id,
    patientId: patient._id,
    specialistId: userMap.specialist._id,
    slotId: slot._id,
    type: 'video',
    status: 'completed',
    scheduledStart: slotStart,
    scheduledEnd: slotEnd,
    videoRoom: {
      roomName: 'aarogya-room-APT-GMD-00461',
      isRecorded: false,
    },
    attendance: {
      outcome: 'completed',
      at: slotStart,
      recordedBy: userMap.specialist._id,
    },
  });

  slot.appointmentId = appointment._id;
  await slot.save();

  // 14. Seed Specialist Consultation Outcome
  const consultationOutcome = await ConsultationOutcome.create({
    appointmentId: appointment._id,
    screeningId: screening._id,
    specialistId: userMap.specialist._id,
    patientId: patient._id,
    clinicalNotes:
      'Video examination with VHW assisting on-site. Mucosa shows suspicious thick keratinization with granular surface on left buccal mucosa. Does not wipe away. Induration confirmed on palpation by VHW under guidance.',
    outcome: 'biopsy_required',
    nextAction: 'Urgent incisional biopsy at Regional Cancer Centre',
    signedAt: slotEnd,
    signatureHash: hashData(`consultation-outcome-${appointment._id}`),
  });

  // 14b. Seed Active Urgent Consultation Request (Section 5.2)
  await ConsultationRequest.create({
    screeningId: screening._id,
    patientId: patient._id,
    referralId: referral._id,
    requestedBy: userMap.mo._id,
    specialistId: userMap.specialist._id,
    specialty: 'head_and_neck_oncology',
    priority: 'urgent',
    reason:
      'Acute burning pain and rapid ulceration of left buccal mucosal lesion. Urgent tele-oncology consult requested.',
    status: 'pending',
    preferredSlot: {
      date: new Date(Date.now() + 86400000),
      timeSlot: '14:00 - 15:00',
    },
  });

  // 15. Seed Biopsy Investigation with Simulated Pathology Report
  const investigation = await Investigation.create({
    patientId: patient._id,
    referralId: referral._id,
    orderedBy: userMap.specialist._id,
    facility: facilityKGH._id,
    facilityId: facilityKGH._id,
    type: 'biopsy',
    status: 'report_received',
    clinicalIndication: 'Oral leukoplakia with induration, suspected high-grade dysplasia',
    anatomicalSite: 'Left buccal mucosa',
    stageTimestamps: {
      advisedAt: slotEnd,
      scheduledAt: new Date(Date.now() - 3600000 * 24 * 6),
      performedAt: new Date(Date.now() - 3600000 * 24 * 5),
      reportReceivedAt: new Date(Date.now() - 3600000 * 24 * 3),
      clinicianReviewedAt: new Date(Date.now() - 3600000 * 24 * 2),
    },
    report: {
      fileStorageKey: `investigations/${patient._id}/pathology_report_biopsy_461.pdf`,
      uploadedBy: userMap.diagnostic_staff._id,
      uploadedAt: new Date(Date.now() - 3600000 * 24 * 3),
      summaryText:
        'HISTOPATHOLOGY EXAMINATION: Specimen labeled left buccal mucosa punch biopsy. Microscopic sections reveal stratified squamous epithelium showing hyperorthokeratosis, basilar hyperplasia, architectural disorder involving lower two-thirds of epithelial thickness, drop-shaped rete ridges, and nuclear pleomorphism. Underlying lamina propria shows chronic mononuclear infiltrate. IMPRESSION: Moderate to severe epithelial dysplasia (Oral Potentially Malignant Disorder - Leukoplakia). No evidence of invasive microcarcinoma in examined sections. Clear surgical excision advised. (SIMULATED SYNTHETIC REPORT - NOT FOR CLINICAL USE)',
      pathologyReportRef: 'KGH-PATH-2026-0892',
      isSimulated: true,
    },
  });

  // 16. Seed Clinician Confirmed Clinical Conclusion
  const clinicalConclusion = await ClinicalConclusion.create({
    patientId: patient._id,
    referralId: referral._id,
    screeningId: screening._id,
    investigationId: investigation._id,
    pathologyReportRef: 'KGH-PATH-2026-0892',
    category: 'precancer',
    anatomicalSite: 'Left buccal mucosa',
    clinicalFindings:
      'Histopathologically verified moderate to severe epithelial dysplasia of left buccal mucosa (Oral Potentially Malignant Disorder). Meets criteria for surgical wide excision.',
    icdCode: 'K13.21 (Leukoplakia of oral mucosa)',
    signedBy: userMap.specialist._id,
    signedByRole: 'specialist',
    signedAt: new Date(Date.now() - 3600000 * 24 * 2),
    signatureHash: hashData(`specialist-conclusion-${userMap.specialist._id}-${investigation._id}-precancer`),
  });

  // 17. Seed Treatment Linkage
  const treatmentLinkage = await TreatmentLinkage.create({
    patientId: patient._id,
    conclusionId: clinicalConclusion._id,
    facility: facilityKGH._id,
    treatmentType: 'surgery',
    status: 'initiated',
    initiationDate: new Date('2026-05-20T09:00:00Z'),
    treatingOncologist: 'Dr. V. Ramana Rao, MCh',
    regimenOrProcedureName: 'Wide local mucosal excision with mucosal graft reconstruction',
    notes:
      'Patient scheduled for elective day-care surgical excision of dysplastic plaque with 5mm clear margin under local anesthesia. Transport linkage coordinated with ITDA Paderu.',
  });

  // 18. Seed Patient Navigation Task & Transport Support
  const followUpTask = await FollowUpTask.create({
    patientId: patient._id,
    navigatorId: userMap.navigator._id,
    taskType: 'investigation_followup',
    priority: 'urgent',
    dueDate: new Date(Date.now() - 3600000 * 24 * 5),
    status: 'completed',
    notes: 'Accompanied patient from Nurmati to KGH Visakhapatnam for biopsy. Provided Telugu counseling and transport.',
  });

  await TransportSupport.create({
    patientId: patient._id,
    navigatorId: userMap.navigator._id,
    facilityId: facilityKGH._id,
    travelDate: new Date(Date.now() - 3600000 * 24 * 5),
    transportMode: 'itda_tribal_ambulance',
    status: 'provided',
    pickupLocation: 'Nurmati Village, G. Madugula',
    escortRequired: true,
    escortName: 'Chittibabu (Navigator)',
    stipendAmountInr: 650,
    notes: 'ITDA tribal health transport van utilized. Patient accompanied by wife and Navigator Chittibabu.',
  });

  logger.info('=== ITDA Paderu Synthetic Seed Completed Successfully! ===');
  return {
    patientCode: 'AD-GMD-00461',
    patientId: patient._id,
    evaluatorAccounts: EVALUATOR_CREDENTIALS,
    facilities: ['PHC-GMADUGULA', 'FAC-KGH-VIZAG'],
  };
};

// Direct script execution
if (process.argv[1] && process.argv[1].endsWith('seedPaderu.js')) {
  mongoose
    .connect(env.MONGODB_URI)
    .then(async () => {
      const res = await seedPaderuData();
      console.log('Seeded successfully:', res);
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed execution error details:', err);
      logger.error('Seed execution error:', err);
      process.exit(1);
    });
}
