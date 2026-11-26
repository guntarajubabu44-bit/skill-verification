import axiosClient from './axiosClient.js';
import { assertDemoDataEnabled } from '../config/dataMode.js';

export const BANNED_SENSITIVE_TERMS = [
  'cancer',
  'malignancy',
  'malignant',
  'carcinoma',
  'tumor',
  'tumour',
  'biopsy positive',
  'oncology diagnosis',
  'terminal',
];

export const NAVIGATOR_LIST = [
  { _id: 'nav-001', name: 'Nav. M. Appalaraju', phone: '9440123450', mandal: 'G. Madugula', activeCases: 14 },
  { _id: 'nav-002', name: 'Nav. G. Swathi', phone: '9440123451', mandal: 'Paderu', activeCases: 11 },
  { _id: 'nav-003', name: 'Nav. P. Somalingam', phone: '9440123452', mandal: 'Chintapalli', activeCases: 9 },
  { _id: 'nav-004', name: 'Nav. V. Devi', phone: '9440123453', mandal: 'Araku Valley', activeCases: 16 },
];

export const CONTACT_CHANNELS = [
  { id: 'phone', labelEn: 'Phone Call', labelTe: 'ఫోన్ కాల్' },
  { id: 'home_visit', labelEn: 'Home Visit (ASHA Escort)', labelTe: 'ఇంటి సందర్శన' },
  { id: 'whatsapp', labelEn: 'WhatsApp Message', labelTe: 'వాట్సాప్ మెసేజ్' },
  { id: 'sms', labelEn: 'SMS Reminder', labelTe: 'ఎస్.ఎం.ఎస్' },
  { id: 'gram_panchayat', labelEn: 'Gram Panchayat Public Broadcast', labelTe: 'గ్రామ పంచాయతీ సమాచారం' },
];

export const CONTACT_OUTCOMES = [
  { id: 'reached_confirmed', labelEn: 'Reached & Confirmed Visit', labelTe: 'హాజరును ధృవీకరించారు', color: 'success' },
  { id: 'no_answer', labelEn: 'No Answer / Ringing', labelTe: 'స్పందన లేదు', color: 'warning' },
  { id: 'out_of_coverage', labelEn: 'Out of Network Coverage', labelTe: 'సిగ్నల్ లేదు (కొండ ప్రాంతం)', color: 'warning' },
  { id: 'phone_switched_off', labelEn: 'Phone Switched Off', labelTe: 'స్విచ్ ఆఫ్', color: 'warning' },
  { id: 'family_member_contacted', labelEn: 'Spoke with Family Member', labelTe: 'కుటుంబ సభ్యులతో మాట్లాడారు', color: 'primary' },
  { id: 'refused', labelEn: 'Hesitation / Refusal Reported', labelTe: 'సంకోచం / నిరాకరణ', color: 'danger' },
];

export const MOCK_NAVIGATOR_WORKLISTS = {
  pending_assessments: [
    {
      _id: 'pw-001',
      patientId: 'pat-001',
      name: 'Pangi Nani',
      patientCode: 'AD-GMAD-2026-0042',
      approxAgeYears: 23,
      sex: 'male',
      village: 'Nurmati',
      mandal: 'G. Madugula',
      preferredLanguage: 'te',
      stage: 'Specialist Assessment',
      stuckDurationDays: 9,
      severity: 'moderate', // normal | moderate | overdue | critical
      designatedHospital: 'King George Hospital (KGH) Visakhapatnam',
      assignedNavigator: 'Nav. M. Appalaraju',
      lastContactAttempt: '2026-11-10T10:00:00Z',
      contactAttemptsCount: 2,
      isEscalated: false,
    },
    {
      _id: 'pw-002',
      patientId: 'pat-002',
      name: 'Vantala Somulu',
      patientCode: 'AD-PAD-2026-0108',
      approxAgeYears: 52,
      sex: 'male',
      village: 'Vanabhasingi',
      mandal: 'Paderu',
      preferredLanguage: 'te',
      stage: 'Specialist Assessment',
      stuckDurationDays: 6,
      severity: 'normal',
      designatedHospital: 'District Hospital Paderu',
      assignedNavigator: 'Nav. G. Swathi',
      lastContactAttempt: '2026-11-12T14:30:00Z',
      contactAttemptsCount: 1,
      isEscalated: false,
    },
  ],

  pending_investigations: [
    {
      _id: 'pw-003',
      patientId: 'pat-003',
      name: 'Gemmeli Lakshmi',
      patientCode: 'AD-CHIN-2026-0211',
      approxAgeYears: 39,
      sex: 'female',
      village: 'Tajangi',
      mandal: 'Chintapalli',
      preferredLanguage: 'te',
      stage: 'Biopsy Specimen Processing',
      stuckDurationDays: 8,
      severity: 'moderate',
      designatedHospital: 'King George Hospital (KGH) Visakhapatnam',
      assignedNavigator: 'Nav. P. Somalingam',
      lastContactAttempt: '2026-11-11T11:00:00Z',
      contactAttemptsCount: 2,
      isEscalated: false,
    },
    {
      _id: 'pw-004',
      patientId: 'pat-004',
      name: 'Pangi Raju',
      patientCode: 'AD-ARAK-2026-0305',
      approxAgeYears: 58,
      sex: 'male',
      village: 'Dumbriguda',
      mandal: 'Araku Valley',
      preferredLanguage: 'en',
      stage: 'CT Scan & Contrast Report',
      stuckDurationDays: 5,
      severity: 'normal',
      designatedHospital: 'King George Hospital (KGH) Visakhapatnam',
      assignedNavigator: 'Nav. V. Devi',
      lastContactAttempt: '2026-11-13T09:15:00Z',
      contactAttemptsCount: 1,
      isEscalated: false,
    },
  ],

  pending_treatment: [
    {
      _id: 'pw-005',
      patientId: 'pat-005',
      name: 'Matsyarasa Apparao',
      patientCode: 'AD-GMAD-2026-0419',
      approxAgeYears: 61,
      sex: 'male',
      village: 'Kudumulu',
      mandal: 'G. Madugula',
      preferredLanguage: 'te',
      stage: 'Treatment Protocol Linkage',
      stuckDurationDays: 12,
      severity: 'overdue', // overdue amber
      designatedHospital: 'King George Hospital (KGH) Visakhapatnam',
      assignedNavigator: 'Nav. M. Appalaraju',
      lastContactAttempt: '2026-11-09T16:00:00Z',
      contactAttemptsCount: 3,
      isEscalated: false,
    },
  ],

  overdue: [
    {
      _id: 'pw-006',
      patientId: 'pat-006',
      name: 'Biddika Seethamma',
      patientCode: 'AD-HUK-2026-0520',
      approxAgeYears: 54,
      sex: 'female',
      village: 'Pedagaruvu',
      mandal: 'Hukumpeta',
      preferredLanguage: 'te',
      stage: 'Missed Follow-up OPD Visit',
      stuckDurationDays: 17,
      severity: 'critical', // critical red (>14 days)
      designatedHospital: 'King George Hospital (KGH) Visakhapatnam',
      assignedNavigator: 'Nav. G. Swathi',
      lastContactAttempt: '2026-11-04T12:00:00Z',
      contactAttemptsCount: 4,
      isEscalated: true,
      escalationReason: 'Severe transport cutoff during heavy rains; patient missed 2 sequential appointments.',
    },
    {
      _id: 'pw-007',
      patientId: 'pat-007',
      name: 'Killo Subba Rao',
      patientCode: 'AD-PAD-2026-0612',
      approxAgeYears: 49,
      sex: 'male',
      village: 'Minumuluru',
      mandal: 'Paderu',
      preferredLanguage: 'te',
      stage: 'Post-Biopsy Surgical Staging Consultation',
      stuckDurationDays: 15,
      severity: 'critical',
      designatedHospital: 'King George Hospital (KGH) Visakhapatnam',
      assignedNavigator: 'Nav. G. Swathi',
      lastContactAttempt: '2026-11-06T11:30:00Z',
      contactAttemptsCount: 3,
      isEscalated: true,
      escalationReason: 'SLA exceeded by 8 days without tertiary attendance.',
    },
  ],
};

export const MOCK_TASKS = [
  {
    _id: 'task-001',
    patientId: 'pat-001',
    title: 'Coordinate 108 Feeder Ambulance transit from Nurmati',
    priority: 'urgent',
    status: 'pending',
    dueDate: '2026-11-18',
  },
  {
    _id: 'task-002',
    patientId: 'pat-001',
    title: 'Deliver Dr. YSR Aarogyasri pre-op nutrition ration kit',
    priority: 'routine',
    status: 'completed',
    dueDate: '2026-11-14',
  },
];

export const navigatorApi = {
  getWorklists: async () => {
    try {
      const response = await axiosClient.get('/navigator/worklists');
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return MOCK_NAVIGATOR_WORKLISTS;
    }
  },

  assignNavigator: async ({ patientId, navigatorId, notes }) => {
    try {
      const response = await axiosClient.post('/navigator/assign', {
        patientId,
        navigatorId,
        notes,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      const nav = NAVIGATOR_LIST.find((n) => n._id === navigatorId);
      return {
        _id: `asgn-${Date.now()}`,
        patientId,
        navigatorId,
        navigatorName: nav?.name || 'Assigned Navigator',
        status: 'active',
        assignedAt: new Date().toISOString(),
      };
    }
  },

  recordContactAttempt: async ({ patientId, channel, outcome, notes, nextFollowUpDate }) => {
    try {
      const response = await axiosClient.post('/navigator/contact-attempts', {
        patientId,
        channel,
        outcome,
        notes,
        nextFollowUpDate,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        _id: `att-${Date.now()}`,
        patientId,
        channel,
        outcome,
        notes,
        timestamp: new Date().toISOString(),
      };
    }
  },

  createFollowUpTask: async ({ patientId, title, priority = 'routine', dueDate, notes }) => {
    try {
      const response = await axiosClient.post('/navigator/tasks', {
        patientId,
        taskType: 'care_coordination',
        priority,
        dueDate,
        notes: `${title} ${notes || ''}`,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        _id: `task-${Date.now()}`,
        patientId,
        title,
        priority,
        status: 'pending',
        dueDate,
      };
    }
  },

  updateFollowUpTask: async (taskId, { status, notes }) => {
    try {
      const response = await axiosClient.patch(`/navigator/tasks/${taskId}`, {
        status,
        notes,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { _id: taskId, status, notes };
    }
  },

  escalatePatient: async ({ patientId, reason, priority = 'critical' }) => {
    try {
      const response = await axiosClient.post(`/navigator/patients/${patientId}/escalate`, {
        reason,
        priority,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        patientId,
        isEscalated: true,
        escalationReason: reason,
        escalatedAt: new Date().toISOString(),
      };
    }
  },

  // Generates strictly non-sensitive reminder preview free of any diagnostic or cancer wording
  getReminderPreview: ({ patient, languagePreference = 'te' }) => {
    const patientName = patient?.name || 'Patient';
    const hospital = patient?.designatedHospital || 'King George Hospital Visakhapatnam';

    if (languagePreference === 'te') {
      return {
        language: 'te',
        channel: 'SMS / Voice Call',
        message: `ఆరోగ్య సంప్రదింపు రిమైండర్: ప్రియమైన ${patientName} గారు, మీ నిర్ణీత సాధారణ ఆరోగ్య సమీక్ష కోసం దయచేసి ${hospital} ఆసుపత్రికి రండి. ఉచిత రవాణా మరియు సహాయక సిబ్బంది అందుబాటులో ఉన్నారు. వివరాల కోసం 104 హెల్ప్‌లైన్‌ను సంప్రదించండి.`,
        isNonSensitive: true,
      };
    }

    return {
      language: 'en',
      channel: 'SMS / Voice Call',
      message: `Health Consultation Reminder: Dear ${patientName}, your scheduled health evaluation is scheduled at ${hospital}. Free tribal travel support and patient navigation assistance are provided. For assistance, contact helpline 104.`,
      isNonSensitive: true,
    };
  },
};

export default navigatorApi;
