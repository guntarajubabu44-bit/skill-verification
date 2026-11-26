import axiosClient from './axiosClient.js';
import { assertDemoDataEnabled } from '../config/dataMode.js';

export const TIMELINE_FILTER_CHIPS = [
  { id: 'all', labelEn: 'All Events', labelTe: 'అన్ని ఈవెంట్లు' },
  { id: 'registration', labelEn: 'Registration', labelTe: 'నమోదు' },
  { id: 'consent', labelEn: 'Consent', labelTe: 'సమ్మతి' },
  { id: 'screenings', labelEn: 'Screenings', labelTe: 'స్క్రీనింగ్' },
  { id: 'photographs', labelEn: 'Photographs', labelTe: 'ఫోటోగ్రాఫ్‌లు' },
  { id: 'ai_history', labelEn: 'AI Output History', labelTe: 'AI సూచన చరిత్ర' },
  { id: 'signed_notes', labelEn: 'Signed Clinical Notes', labelTe: 'సంతకం చేసిన నోట్స్' },
  { id: 'video_consultations', labelEn: 'Video Consultations', labelTe: 'వీడియో సంప్రదింపులు' },
  { id: 'referrals', labelEn: 'Referrals', labelTe: 'రిఫరల్స్' },
  { id: 'investigations', labelEn: 'Investigations & Reports', labelTe: 'పరిశోధనలు & రిపోర్ట్‌లు' },
  { id: 'clinician_diagnosis', labelEn: 'Clinician Diagnosis', labelTe: 'వైద్య నిర్ధారణ' },
  { id: 'treatment_linkage', labelEn: 'Treatment Linkage', labelTe: 'చికిత్స అనుసంధానం' },
  { id: 'follow_ups', labelEn: 'Follow-ups', labelTe: 'ఫాలో-అప్‌లు' },
  { id: 'missed_appointments', labelEn: 'Missed Appointments', labelTe: 'హాజరుకాని సందర్శనలు' },
];

export const MOCK_TIMELINE_EVENTS = [
  {
    _id: 'evt-001',
    patientId: 'pat-001',
    category: 'registration',
    action: 'Patient Demographic Registration',
    actionTe: 'రోగి వివరాల ప్రాథమిక నమోదు',
    user: {
      fullName: 'Kumari Lakshmi',
      role: 'health_worker',
      designation: 'Village Health Worker (ASHA)',
    },
    timestamp: '2026-11-01T09:30:00Z',
    version: 1,
    summary: 'Enrolled Pangi Nani (23y M) from Nurmati village, G. Madugula mandal. Habits: tobacco chewing for 5 years.',
    details: {
      village: 'Nurmati',
      mandal: 'G. Madugula',
      habits: 'Tobacco/Gutkha (5 years, 3 times daily)',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-01T09:30:00Z',
        author: 'Kumari Lakshmi (health_worker)',
        diff: 'Initial patient record created with demographic identity and habit risk factors.',
      },
    ],
  },
  {
    _id: 'evt-002',
    patientId: 'pat-001',
    category: 'consent',
    action: 'Informed Consent Recorded',
    actionTe: 'సమాచార సమ్మతి నమోదు చేయబడింది',
    user: {
      fullName: 'Kumari Lakshmi',
      role: 'health_worker',
      designation: 'Village Health Worker (ASHA)',
    },
    timestamp: '2026-11-01T09:35:00Z',
    version: 1,
    summary: 'Plain-language Telugu consent audio played and biometric/oral consent recorded directly from patient.',
    details: {
      consentGivenBy: 'Patient Self (Pangi Nani)',
      language: 'te-IN',
      audioPlaybackCompleted: true,
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-01T09:35:00Z',
        author: 'Kumari Lakshmi (health_worker)',
        diff: 'Consent state established. Checkbox affirmed.',
      },
    ],
  },
  {
    _id: 'evt-003',
    patientId: 'pat-001',
    category: 'screenings',
    action: 'Frontline Oral Visual Examination',
    actionTe: 'నోటి దృశ్య స్క్రీనింగ్ నిర్వహించబడింది',
    user: {
      fullName: 'Kumari Lakshmi',
      role: 'health_worker',
      designation: 'Village Health Worker (ASHA)',
    },
    timestamp: '2026-11-01T09:45:00Z',
    version: 1,
    summary: '5-site photographic visual inspection conducted: right buccal mucosa identified with 2.5cm ulcerative lesion with elevated margins.',
    details: {
      symptoms: 'Persistent mouth ulcers (>4 weeks), restricted opening (2.8 fingers)',
      qualityScore: 'Pass (Laplacian variance 142, Luminance 128)',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-01T09:45:00Z',
        author: 'Kumari Lakshmi (health_worker)',
        diff: 'Screening submission uploaded with 5 oral site photographs.',
      },
    ],
  },
  {
    _id: 'evt-004',
    patientId: 'pat-001',
    category: 'photographs',
    action: 'Oral Photographic Capture (5 Sites)',
    actionTe: 'నోటి ఛాయాచిత్రాలు భద్రపరచబడ్డాయి',
    user: {
      fullName: 'Kumari Lakshmi',
      role: 'health_worker',
      designation: 'Village Health Worker (ASHA)',
    },
    timestamp: '2026-11-01T09:46:00Z',
    version: 1,
    summary: 'Captured high-definition mucosal images of buccal mucosa, tongue, floor of mouth, and palate.',
    thumbnails: [
      {
        site: 'Right Buccal Mucosa',
        url: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&w=300&q=80',
        quality: 'Good (No glare/blur)',
      },
      {
        site: 'Dorsal & Lateral Tongue',
        url: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=300&q=80',
        quality: 'Good',
      },
    ],
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-01T09:46:00Z',
        author: 'Kumari Lakshmi (health_worker)',
        diff: 'Photographs encrypted with AES-GCM and stored in private bucket.',
      },
    ],
  },
  {
    _id: 'evt-005',
    patientId: 'pat-001',
    category: 'ai_history',
    action: 'AI Triage Advisory Generated',
    actionTe: 'AI సూచన ఉత్పత్తి చేయబడింది',
    user: {
      fullName: 'AarogyaDrishti AI Inference Engine v2.4',
      role: 'ai_engine',
      designation: 'Clinical Decision-Support Model',
    },
    timestamp: '2026-11-01T09:48:00Z',
    version: 1,
    summary: 'AI Advisory: Suspicious finding for clinical review. Model confidence 0.88 on right buccal mucosa lesion. NOT FOR CLINICAL USE.',
    details: {
      modelName: 'Aarogya-OralNet-Mobile-v2.4',
      inferenceLatencyMs: 420,
      classification: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-01T09:48:00Z',
        author: 'AarogyaDrishti AI Engine',
        diff: 'Automated triage inference completed with localization coordinates.',
      },
    ],
  },
  {
    _id: 'evt-006',
    patientId: 'pat-001',
    category: 'signed_notes',
    action: 'PHC Medical Officer Clinical Decision Signed',
    actionTe: 'PHC వైద్యాధికారి నోట్ సంతకం చేయబడింది',
    user: {
      fullName: 'Dr. Ramesh Kumar',
      role: 'mo',
      designation: 'Medical Officer, PHC G. Madugula',
    },
    timestamp: '2026-11-02T11:15:00Z',
    version: 2,
    summary: 'MO Review: Agreed with AI advisory. Induration palpable. Exophytic lesion with bleeding on probing. Immediate tertiary referral advised.',
    details: {
      decision: 'AGREE_WITH_AI',
      clinicalNotes: 'Well-demarcated ulcerative lesion, everted edges, indurated base. Suspect OPMD / early malignancy.',
      digitalSignature: 'HMAC-SHA256: 8a93f4e1902c...',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-02T10:45:00Z',
        author: 'Dr. Ramesh Kumar (mo)',
        diff: 'Initial draft clinical assessment entered.',
      },
      {
        version: 2,
        timestamp: '2026-11-02T11:15:00Z',
        author: 'Dr. Ramesh Kumar (mo)',
        diff: 'Added digital signature hash and generated tertiary oncology referral.',
      },
    ],
  },
  {
    _id: 'evt-007',
    patientId: 'pat-001',
    category: 'referrals',
    action: 'Tertiary Referral Issued',
    actionTe: 'ఉన్నత ఆసుపత్రి రిఫరల్ జారీ చేయబడింది',
    user: {
      fullName: 'Dr. Ramesh Kumar',
      role: 'mo',
      designation: 'Medical Officer, PHC G. Madugula',
    },
    timestamp: '2026-11-02T11:20:00Z',
    version: 1,
    summary: 'Referral Code REF-2026-8812 to King George Hospital (KGH) Visakhapatnam. Priority: URGENT (SLA < 7 Days).',
    details: {
      referralCode: 'REF-2026-8812',
      hospital: 'King George Hospital (KGH) Visakhapatnam',
      priority: 'urgent',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-02T11:20:00Z',
        author: 'Dr. Ramesh Kumar (mo)',
        diff: 'Referral dispatched with transport navigation escort assigned.',
      },
    ],
  },
  {
    _id: 'evt-008',
    patientId: 'pat-001',
    category: 'video_consultations',
    action: 'Tele-Oncology Video Consultation Conducted',
    actionTe: 'టెలిమెడిసిన్ వీడియో సంప్రదింపు జరిగింది',
    user: {
      fullName: 'Dr. A. K. Rao',
      role: 'specialist',
      designation: 'Head & Neck Surgical Oncologist, KGH',
    },
    timestamp: '2026-11-05T14:30:00Z',
    version: 1,
    summary: '22-minute encrypted WebRTC tele-consultation with patient and PHC MO. Clear mucosal view. Biopsy strongly indicated.',
    details: {
      durationMinutes: 22,
      recommendation: 'Incisional punch biopsy under local anesthesia at KGH Outpatient Oncology.',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-05T14:30:00Z',
        author: 'Dr. A. K. Rao (specialist)',
        diff: 'Consultation notes and electronic investigation requisition created.',
      },
    ],
  },
  {
    _id: 'evt-009',
    patientId: 'pat-001',
    category: 'investigations',
    action: 'Biopsy Specimen Collected & Report Uploaded',
    actionTe: 'బయాప్సీ నమూనా సేకరణ మరియు ల్యాబ్ రిపోర్ట్',
    user: {
      fullName: 'S. Appala Naidu',
      role: 'diagnostic_staff',
      designation: 'Senior Pathology Technologist, KGH',
    },
    timestamp: '2026-11-12T16:00:00Z',
    version: 2,
    summary: 'Order INV-2026-0101: 4mm punch biopsy specimen processed. Verified report biopsy-kgh-8812.pdf uploaded. Virus scan passed.',
    details: {
      orderNumber: 'INV-2026-0101',
      specimenType: 'Tissue Biopsy',
      reportFile: 'biopsy-kgh-8812.pdf (2.45 MB)',
      virusScanStatus: 'clean',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-10T11:00:00Z',
        author: 'S. Appala Naidu (diagnostic_staff)',
        diff: 'Specimen received in 10% formalin.',
      },
      {
        version: 2,
        timestamp: '2026-11-12T16:00:00Z',
        author: 'S. Appala Naidu (diagnostic_staff)',
        diff: 'Histopathology digital slide scanned and verified report PDF attached.',
      },
    ],
  },
  {
    _id: 'evt-010',
    patientId: 'pat-001',
    category: 'clinician_diagnosis',
    action: 'Clinical Conclusion: Pathology-Confirmed Malignancy',
    actionTe: 'పాథాలజీ నిర్ధారిత క్యాన్సర్ నమోదు చేయబడింది',
    user: {
      fullName: 'Dr. A. K. Rao',
      role: 'specialist',
      designation: 'Head & Neck Surgical Oncologist, KGH',
    },
    timestamp: '2026-11-13T17:30:00Z',
    version: 1,
    summary: 'Conclusion signed: Well-differentiated squamous cell carcinoma (ICD-10 C06.0). Linked to biopsy report biopsy-kgh-8812.pdf. cT2 N0 M0 Stage II.',
    details: {
      category: 'pathology_confirmed_malignancy',
      icd10: 'C06.0',
      linkedReport: 'biopsy-kgh-8812.pdf',
      tnmStage: 'cT2 N0 M0 (Stage II)',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-13T17:30:00Z',
        author: 'Dr. A. K. Rao (specialist)',
        diff: 'Definitive diagnosis signed with cryptographic signature hash.',
      },
    ],
  },
  {
    _id: 'evt-011',
    patientId: 'pat-001',
    category: 'treatment_linkage',
    action: 'Surgical Protocol Linked under Dr. YSR Aarogyasri',
    actionTe: 'డా. వైఎస్సార్ ఆరోగ్యశ్రీ కింద శస్త్రచికిత్స నమోదు',
    user: {
      fullName: 'Dr. A. K. Rao',
      role: 'specialist',
      designation: 'Head & Neck Surgical Oncologist, KGH',
    },
    timestamp: '2026-11-14T11:00:00Z',
    version: 1,
    summary: 'Wide local excision with margin clearance and supraomohyoid neck dissection scheduled for 2026-11-20. 100% cashless tribal coverage.',
    details: {
      treatmentModality: 'Surgery (Wide Local Excision)',
      initiationDate: '2026-11-20',
      scheme: 'Dr. YSR Aarogyasri Scheme',
      status: 'planned',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-14T11:00:00Z',
        author: 'Dr. A. K. Rao (specialist)',
        diff: 'Surgical admission booking confirmed at KGH Oncology Ward.',
      },
    ],
  },
  {
    _id: 'evt-012',
    patientId: 'pat-001',
    category: 'follow_ups',
    action: 'Community Health Worker Pre-Op Home Visit',
    actionTe: 'ఆరోగ్య కార్యకర్త ముందస్తు ఇంటి సందర్శన',
    user: {
      fullName: 'Kumari Lakshmi',
      role: 'health_worker',
      designation: 'Village Health Worker (ASHA)',
    },
    timestamp: '2026-11-14T15:00:00Z',
    version: 1,
    summary: 'Visited patient household in Nurmati. Family counselled on surgical timeline and post-op care. Free ITDA ambulance arranged for transit.',
    details: {
      counselingGiven: true,
      transportArranged: '108 / ITDA Tribal Feeder Ambulance',
      nutritionKitDelivered: true,
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-14T15:00:00Z',
        author: 'Kumari Lakshmi (health_worker)',
        diff: 'Community pre-op counseling recorded.',
      },
    ],
  },
  {
    _id: 'evt-013',
    patientId: 'pat-001',
    category: 'missed_appointments',
    action: 'Prior Missed Clinic Visit Logged & Rescheduled',
    actionTe: 'గతంలో తప్పిపోయిన సందర్శన రికార్డు చేయబడింది',
    user: {
      fullName: 'Reception Desk Navigator',
      role: 'specialist',
      designation: 'KGH Oncology Clinic Navigation Staff',
    },
    timestamp: '2026-11-08T10:00:00Z',
    version: 1,
    summary: 'Initial OPD appointment on Nov 8 was missed due to seasonal heavy rain and road blockage in Chintapalli ghat section. Rescheduled to Nov 10.',
    details: {
      missedReason: 'transport_unavailable (Heavy rain in tribal ghat section)',
      resolution: 'Rebooked for Nov 10; VHW coordinated transit.',
    },
    versionHistory: [
      {
        version: 1,
        timestamp: '2026-11-08T10:00:00Z',
        author: 'Reception Desk Navigator',
        diff: 'Missed visit reason recorded with navigator follow-up alert.',
      },
    ],
  },
];

export const MOCK_AUDIT_LOGS = [
  {
    _id: 'aud-001',
    timestamp: '2026-11-14T15:30:00Z',
    actorId: 'usr-spec-001',
    actorName: 'Dr. A. K. Rao',
    actorRole: 'specialist',
    action: 'CLINICAL_CONCLUSION_RECORDED',
    resourceType: 'ClinicalConclusion',
    resourceId: 'concl-001',
    patientId: 'pat-001',
    ipAddress: '10.240.12.84',
    sessionHash: 'sha256:7f4a9b...',
    metadata: {
      category: 'pathology_confirmed_malignancy',
      linkedReport: 'biopsy-kgh-8812.pdf',
    },
  },
  {
    _id: 'aud-002',
    timestamp: '2026-11-14T11:05:00Z',
    actorId: 'usr-spec-001',
    actorName: 'Dr. A. K. Rao',
    actorRole: 'specialist',
    action: 'TREATMENT_LINKAGE_CREATED',
    resourceType: 'TreatmentLinkage',
    resourceId: 'treat-001',
    patientId: 'pat-001',
    ipAddress: '10.240.12.84',
    sessionHash: 'sha256:7f4a9b...',
    metadata: {
      facility: 'King George Hospital',
      modality: 'surgery',
    },
  },
  {
    _id: 'aud-003',
    timestamp: '2026-11-12T16:02:00Z',
    actorId: 'usr-diag-001',
    actorName: 'S. Appala Naidu',
    actorRole: 'diagnostic_staff',
    action: 'INVESTIGATION_REPORT_UPLOADED',
    resourceType: 'Investigation',
    resourceId: 'inv-001',
    patientId: 'pat-001',
    ipAddress: '10.240.15.19',
    sessionHash: 'sha256:3d21ef...',
    metadata: {
      fileName: 'biopsy-kgh-8812.pdf',
      fileSizeBytes: 2450000,
    },
  },
  {
    _id: 'aud-004',
    timestamp: '2026-11-02T11:16:00Z',
    actorId: 'usr-mo-001',
    actorName: 'Dr. Ramesh Kumar',
    actorRole: 'mo',
    action: 'CLINICAL_NOTE_SIGNED',
    resourceType: 'Screening',
    resourceId: 'scr-001',
    patientId: 'pat-001',
    ipAddress: '10.240.22.10',
    sessionHash: 'sha256:8a12bc...',
    metadata: {
      decision: 'AGREE_WITH_AI',
      referralCreated: true,
    },
  },
  {
    _id: 'aud-005',
    timestamp: '2026-11-01T09:49:00Z',
    actorId: 'usr-ai-001',
    actorName: 'Aarogya-OralNet-AI',
    actorRole: 'system',
    action: 'AI_INFERENCE_COMPLETED',
    resourceType: 'Screening',
    resourceId: 'scr-001',
    patientId: 'pat-001',
    ipAddress: '127.0.0.1',
    sessionHash: 'sha256:9c01aa...',
    metadata: {
      finding: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
    },
  },
  {
    _id: 'aud-006',
    timestamp: '2026-11-01T09:31:00Z',
    actorId: 'usr-vhw-001',
    actorName: 'Kumari Lakshmi',
    actorRole: 'health_worker',
    action: 'PATIENT_ENROLLED',
    resourceType: 'Patient',
    resourceId: 'pat-001',
    patientId: 'pat-001',
    ipAddress: '192.168.1.45',
    sessionHash: 'sha256:4b55dd...',
    metadata: {
      village: 'Nurmati',
    },
  },
];

export const timelineApi = {
  getPatientTimeline: async (patientId) => {
    try {
      const response = await axiosClient.get(`/patients/${patientId}/timeline`);
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return MOCK_TIMELINE_EVENTS.filter((e) => !e.patientId || e.patientId === patientId);
    }
  },

  getAuditLogs: async ({ page = 1, limit = 20, actor = '', action = '' } = {}) => {
    try {
      const response = await axiosClient.get('/audit/logs', {
        params: { page, limit, actor, action },
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        logs: MOCK_AUDIT_LOGS,
        total: MOCK_AUDIT_LOGS.length,
        page,
        totalPages: 1,
      };
    }
  },

  recordBreakGlassAccess: async ({ patientId, reason, actorRole }) => {
    try {
      const response = await axiosClient.post(`/patients/${patientId}/break-glass`, {
        reason,
        actorRole,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        breakGlassId: `BG-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        patientId,
        reason,
        timestamp: new Date().toISOString(),
        status: 'active_emergency_access',
      };
    }
  },
};

export default timelineApi;
