import axiosClient from './axiosClient.js';
import { assertDemoDataEnabled } from '../config/dataMode.js';

export const INVESTIGATION_TYPES = [
  { id: 'clinical_reexam', labelEn: 'Clinical Re-examination', labelTe: 'క్లినికల్ పునఃపరిశీలన' },
  { id: 'biopsy', labelEn: 'Biopsy (Incisional / Punch)', labelTe: 'బయాప్సీ' },
  { id: 'histopathology', labelEn: 'Histopathology', labelTe: 'హిస్టోపాథాలజీ' },
  { id: 'ct', labelEn: 'CT Scan (Head & Neck)', labelTe: 'సీటీ స్కాన్' },
  { id: 'mri', labelEn: 'MRI (when clinically indicated)', labelTe: 'ఎంఆర్ఐ' },
  { id: 'other', labelEn: 'Other Diagnostic Investigation', labelTe: 'ఇతర పరీక్ష' },
];

export const PIPELINE_STAGES = [
  { id: 'advised', labelEn: 'Advised', labelTe: 'సిఫార్సు చేయబడింది' },
  { id: 'scheduled', labelEn: 'Scheduled', labelTe: 'షెడ్యూల్ చేయబడింది' },
  { id: 'sample_collected', labelEn: 'Performed / Sample Collected', labelTe: 'నమూనా సేకరించబడింది' },
  { id: 'report_pending', labelEn: 'Report Pending', labelTe: 'నివేదిక పెండింగ్‌లో ఉంది' },
  { id: 'report_received', labelEn: 'Report Received', labelTe: 'నివేదిక అందింది' },
  { id: 'clinician_reviewed', labelEn: 'Clinician Reviewed', labelTe: 'వైద్యులు సమీక్షించారు' },
  { id: 'next_action', labelEn: 'Next Action', labelTe: 'తదుపరి చర్య' },
];

export const ALLOWED_TRANSITIONS = {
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

export const CONCLUSION_CATEGORIES = [
  {
    id: 'screen_positive_abnormality',
    labelEn: 'Screen-positive abnormality',
    labelTe: 'స్క్రీన్-పాజిటివ్ అసాధారణత',
    descriptionEn:
      'Initial non-specific mucosal lesion or erythema noted during primary visual screening requiring scheduled observation.',
    descriptionTe:
      'ప్రాథమిక దృశ్య స్క్రీనింగ్‌లో గుర్తించబడిన తాత్కాలిక పుండు లేదా ఎరుపు మచ్చ, నిశిత పరిశీలన అవసరం.',
    requiresPathology: false,
  },
  {
    id: 'clinical_suspicion',
    labelEn: 'Clinical suspicion',
    labelTe: 'క్లినికల్ అనుమానం',
    descriptionEn:
      'High clinical index of suspicion for oral potentially malignant disorder (OPMD) based on clinical inspection and habit history.',
    descriptionTe:
      'అలవాట్లు మరియు క్లినికల్ తనిఖీ ఆధారంగా నోటి ముందస్తు క్యాన్సర్ మార్పులపై బలమైన వైద్య అనుమానం.',
    requiresPathology: false,
  },
  {
    id: 'precancer',
    labelEn: 'Precancer',
    labelTe: 'ప్రీక్యాన్సర్ (ముందస్తు దశ)',
    descriptionEn:
      'Clinically identified leukoplakia, erythroplakia, oral submucous fibrosis (OSMF), or lichen planus with dysplastic risk.',
    descriptionTe:
      'ల్యూకోప్లాకియా, ఎరిత్రోప్లాకియా, లేదా ఓరల్ సబ్‌మ్యూకస్ ఫైబ్రోసిస్ (OSMF) వంటి నిర్ధారించబడిన ముందస్తు దశ.',
    requiresPathology: false,
  },
  {
    id: 'pathology_confirmed_malignancy',
    labelEn: 'Pathology-confirmed malignancy',
    labelTe: 'పాథాలజీ నిర్ధారిత క్యాన్సర్',
    descriptionEn:
      'Malignancy definitive on tissue biopsy and histological examination (e.g., squamous cell carcinoma).',
    descriptionTe:
      'కణజాల బయాప్సీ మరియు హిస్టోపాథాలజీ పరీక్ష ద్వారా ఖచ్చితంగా నిర్ధారించబడిన క్యాన్సర్ (ఉదా: స్క్వామస్ సెల్ కార్సినోమా).',
    requiresPathology: true,
  },
];

export const MOCK_INVESTIGATIONS = [
  {
    _id: 'inv-001',
    orderNumber: 'INV-2026-0101',
    patientId: 'pat-001',
    patient: {
      _id: 'pat-001',
      patientCode: 'AD-GMAD-2026-0042',
      name: 'Pangi Nani',
      approxAgeYears: 23,
      sex: 'male',
      village: 'Nurmati',
      mandal: 'G. Madugula',
    },
    type: 'biopsy',
    status: 'report_received',
    anatomicalSite: 'Right Buccal Mucosa',
    clinicalIndication: 'Ulcerated exophytic lesion with induration for 4 weeks; suspect squamous cell carcinoma.',
    priority: 'urgent',
    facility: {
      _id: 'fac-001',
      name: 'King George Hospital (KGH) Visakhapatnam',
      type: 'tertiary_cancer_center',
    },
    orderedBy: {
      name: 'Dr. A. K. Rao',
      role: 'specialist',
    },
    stageTimestamps: {
      advisedAt: '2026-11-10T09:00:00Z',
      scheduledAt: '2026-11-11T10:00:00Z',
      performedAt: '2026-11-12T11:30:00Z',
      reportPendingAt: '2026-11-12T14:00:00Z',
      reportReceivedAt: '2026-11-13T16:00:00Z',
    },
    report: {
      fileKey: 'private-uploads/biopsy-kgh-8812.pdf',
      fileName: 'biopsy-kgh-8812.pdf',
      fileSizeBytes: 2450000,
      mime: 'application/pdf',
      uploadedBy: 'Diagnostic Staff (KGH Pathology Lab)',
      receivedAt: '2026-11-13T16:00:00Z',
      logisticsSummary: 'Specimen fixed in 10% neutral buffered formalin. Microscopic review complete.',
      virusScanStatus: 'clean',
    },
  },
  {
    _id: 'inv-002',
    orderNumber: 'INV-2026-0102',
    patientId: 'pat-002',
    patient: {
      _id: 'pat-002',
      patientCode: 'AD-PAD-2026-0108',
      name: 'Vantala Somulu',
      approxAgeYears: 52,
      sex: 'male',
      village: 'Vanabhasingi',
      mandal: 'Paderu',
    },
    type: 'histopathology',
    status: 'advised',
    anatomicalSite: 'Left lateral border of tongue',
    clinicalIndication: 'Non-healing erythroplakic patch with firm base; requires tissue confirmation.',
    priority: 'urgent',
    facility: {
      _id: 'fac-001',
      name: 'King George Hospital (KGH) Visakhapatnam',
      type: 'tertiary_cancer_center',
    },
    orderedBy: {
      name: 'Dr. Ramesh Kumar',
      role: 'mo',
    },
    stageTimestamps: {
      advisedAt: '2026-11-13T10:00:00Z',
    },
    report: null,
  },
  {
    _id: 'inv-003',
    orderNumber: 'INV-2026-0103',
    patientId: 'pat-003',
    patient: {
      _id: 'pat-003',
      patientCode: 'AD-CHIN-2026-0211',
      name: 'Gemmeli Lakshmi',
      approxAgeYears: 39,
      sex: 'female',
      village: 'Tajangi',
      mandal: 'Chintapalli',
    },
    type: 'clinical_reexam',
    status: 'scheduled',
    anatomicalSite: 'Lower labial mucosa',
    clinicalIndication: 'Homogeneous leukoplakic plaque after 14-day tobacco cessation trial.',
    priority: 'routine',
    facility: {
      _id: 'fac-002',
      name: 'District Hospital Paderu',
      type: 'district_hospital',
    },
    orderedBy: {
      name: 'Dr. Ramesh Kumar',
      role: 'mo',
    },
    stageTimestamps: {
      advisedAt: '2026-11-11T09:00:00Z',
      scheduledAt: '2026-11-12T14:00:00Z',
    },
    report: null,
  },
  {
    _id: 'inv-004',
    orderNumber: 'INV-2026-0104',
    patientId: 'pat-004',
    patient: {
      _id: 'pat-004',
      patientCode: 'AD-ARAK-2026-0305',
      name: 'Pangi Raju',
      approxAgeYears: 58,
      sex: 'male',
      village: 'Dumbriguda',
      mandal: 'Araku Valley',
    },
    type: 'ct',
    status: 'sample_collected',
    anatomicalSite: 'Retromolar trigone & neck nodal basins',
    clinicalIndication: 'Assess deep fascial infiltration and level II/III cervical lymphadenopathy.',
    priority: 'urgent',
    facility: {
      _id: 'fac-001',
      name: 'King George Hospital (KGH) Visakhapatnam',
      type: 'tertiary_cancer_center',
    },
    orderedBy: {
      name: 'Dr. A. K. Rao',
      role: 'specialist',
    },
    stageTimestamps: {
      advisedAt: '2026-11-09T11:00:00Z',
      scheduledAt: '2026-11-10T10:00:00Z',
      performedAt: '2026-11-12T09:30:00Z',
    },
    report: null,
  },
];

export const MOCK_CLINICAL_CONCLUSIONS = [
  {
    _id: 'concl-001',
    patientId: 'pat-001',
    category: 'pathology_confirmed_malignancy',
    anatomicalSite: 'Right Buccal Mucosa',
    clinicalFindings: 'Well-differentiated squamous cell carcinoma confirmed on punch biopsy. Tumor size 2.8cm, no palpable cervical nodes (cT2 N0 M0).',
    icdCode: 'C06.0',
    pathologyReportRef: 'biopsy-kgh-8812.pdf',
    investigationId: 'inv-001',
    staging: {
      t: 'T2',
      n: 'N0',
      m: 'M0',
      stageGroup: 'Stage II',
    },
    provisionalRecommendation: 'Wide local excision with margin clearance and supraomohyoid neck dissection.',
    clinician: {
      name: 'Dr. A. K. Rao',
      role: 'specialist',
      signedAt: '2026-11-13T17:30:00Z',
    },
  },
];

export const MOCK_TREATMENT_LINKAGES = [
  {
    _id: 'treat-001',
    patientId: 'pat-001',
    facilityId: 'fac-001',
    facilityName: 'King George Hospital (KGH) Visakhapatnam',
    treatmentType: 'surgery',
    status: 'planned',
    initiationDate: '2026-11-20',
    financialScheme: 'aarogyasri',
    treatingOncologist: 'Dr. A. K. Rao (Head & Neck Oncology)',
    notes: 'Pre-operative cardiac and pulmonary clearance in progress. Covered under Dr. YSR Aarogyasri scheme.',
  },
];

export const investigationApi = {
  // 1. Order new investigation (Clinicians only)
  orderInvestigation: async ({
    patientId,
    referralId,
    facilityId,
    type,
    clinicalIndication,
    anatomicalSite,
    priority = 'routine',
  }) => {
    try {
      const response = await axiosClient.post('/investigations', {
        patientId,
        referralId,
        facilityId,
        type,
        clinicalIndication,
        anatomicalSite,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      // Fallback for prototype / sandbox
      const newOrder = {
        _id: `inv-${Date.now()}`,
        orderNumber: `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        patientId,
        type,
        status: 'advised',
        clinicalIndication,
        anatomicalSite,
        priority,
        stageTimestamps: { advisedAt: new Date().toISOString() },
        report: null,
      };
      return newOrder;
    }
  },

  // 2. Update investigation status (with state machine validation)
  updateInvestigationStatus: async (investigationId, { targetStatus, notes = '' }) => {
    try {
      const response = await axiosClient.patch(`/investigations/${investigationId}/status`, {
        targetStatus,
        notes,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { _id: investigationId, status: targetStatus, notes };
    }
  },

  // 3. Upload report (Diagnostic Staff, Clinicians)
  uploadReport: async (investigationId, file, { logisticsSummary = '', onProgress = () => {} } = {}) => {
    try {
      const formData = new FormData();
      formData.append('report', file);
      formData.append('logisticsSummary', logisticsSummary);

      const response = await axiosClient.post(`/investigations/${investigationId}/report`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            onProgress(percentCompleted);
          }
        },
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      // Return simulated uploaded report with virus scan pending
      return {
        _id: investigationId,
        status: 'report_received',
        report: {
          fileKey: `private-uploads/${file.name}`,
          fileName: file.name,
          fileSizeBytes: file.size,
          mime: file.type || 'application/pdf',
          uploadedBy: 'Diagnostic Staff Desk',
          receivedAt: new Date().toISOString(),
          logisticsSummary: logisticsSummary || 'Sample evaluated and verified.',
          virusScanStatus: 'pending_scan',
        },
      };
    }
  },

  // 4. Clinician Review (MO/Specialist)
  reviewInvestigation: async (investigationId, { clinicalFindings, decision, nextAction }) => {
    try {
      const response = await axiosClient.post(`/investigations/${investigationId}/review`, {
        clinicalFindings,
        decision,
        nextAction,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        _id: investigationId,
        status: nextAction ? 'next_action' : 'clinician_reviewed',
        clinicianReview: {
          reviewedAt: new Date().toISOString(),
          clinicalFindings,
          decision,
          nextAction,
        },
      };
    }
  },

  // 5. Clinical Conclusion
  createClinicalConclusion: async (conclusionData) => {
    try {
      const response = await axiosClient.post('/clinical-conclusions', conclusionData);
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        _id: `concl-${Date.now()}`,
        ...conclusionData,
        createdAt: new Date().toISOString(),
      };
    }
  },

  // 6. Treatment Linkage
  createTreatmentLinkage: async (linkageData) => {
    try {
      const response = await axiosClient.post('/treatment-linkages', linkageData);
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        _id: `treat-${Date.now()}`,
        ...linkageData,
        createdAt: new Date().toISOString(),
      };
    }
  },

  updateTreatmentStatus: async (linkageId, { status, notes }) => {
    try {
      const response = await axiosClient.patch(`/treatment-linkages/${linkageId}/status`, {
        status,
        notes,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { _id: linkageId, status, notes };
    }
  },
};

export default investigationApi;
