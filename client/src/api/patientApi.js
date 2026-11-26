import axiosClient from './axiosClient.js';
import { assertDemoDataEnabled } from '../config/dataMode.js';

export const DEFAULT_MOCK_PATIENT = {
  _id: 'pat-001',
  patientCode: 'AD-GMD-00461',
  demographics: {
    name: 'Pangi Nani',
    approxAgeYears: 23,
    gender: 'male',
    phone: '9848022338',
    address: {
      hamlet: 'Pedaguda',
      village: 'Nurmati',
      gramPanchayat: 'Nurmati',
      mandal: 'G. Madugula',
      district: 'Alluri Sitharama Raju',
      pinCode: '531027',
      phc: 'PHC G. Madugula',
    },
  },
  habits: {
    tobaccoChewing: { current: true, durationYears: 18, frequencyPerDay: 6, productType: 'Khaini / Raw Tobacco' },
    smoking: { current: false, reverseSmoking: false },
    alcohol: { current: false },
  },
  symptoms: [
    { symptom: 'Persistent white lesion / patch on buccal mucosa (>3 weeks)' },
    { symptom: 'Burning sensation when ingesting spicy food' },
  ],
  riskTier: 'HIGH',
  status: 'active',
  registeredAt: '2026-11-01T09:30:00Z',
  activeConsent: {
    screening: true,
    photography: true,
    telemedicine: true,
    givenAt: '2026-11-01T09:30:00Z',
  },
};

export const patientApi = {
  /**
   * Check for duplicate patient candidate records
   * @param {Object} data - { name, approxAgeYears, village, phone }
   */
  checkDuplicates: async (data) => {
    try {
      const res = await axiosClient.post('/patients/check-duplicates', data);
      return res.data;
    } catch (e) {
      assertDemoDataEnabled(e);
      return { duplicates: [] };
    }
  },

  /**
   * Real-time Patient Registration with Name, Mobile Number, and Password/OTP
   */
  registerPatientRealtime: async (data) => {
    try {
      const res = await axiosClient.post('/auth/patient-register', data);
      return res.data || res;
    } catch (e) {
      assertDemoDataEnabled(e);
      console.warn('Real-time patient register API failed, fallback:', e);
      return {
        user: {
          id: `usr-${Date.now()}`,
          fullName: data.name || data.fullName,
          phone: data.phone,
          role: 'patient',
        },
        patient: {
          _id: `pat-${Date.now()}`,
          patientCode: `AD-GMD-${Math.floor(10000 + Math.random() * 90000)}`,
          name: data.name || data.fullName,
          phone: data.phone,
          approxAgeYears: Number(data.approxAgeYears || data.age) || 45,
          sex: data.sex || data.gender || 'female',
          village: data.village || 'Nurmati',
          mandal: data.mandal || 'G. Madugula',
        },
        accessToken: `demo-jwt-patient-${Date.now()}`,
      };
    }
  },

  /**
   * Request Real-Time Mobile OTP
   */
  requestOtp: async (phone) => {
    try {
      const res = await axiosClient.post('/auth/request-otp', { phone });
      return res.data || res;
    } catch (e) {
      assertDemoDataEnabled(e);
      return {
        phone,
        otp: '2026',
        messageEn: 'OTP 2026 sent to ' + phone,
      };
    }
  },

  /**
   * Verify Real-Time Mobile OTP and Log in
   */
  verifyOtp: async (phone, otp) => {
    try {
      const res = await axiosClient.post('/auth/verify-otp', { phone, otp });
      return res.data || res;
    } catch (e) {
      assertDemoDataEnabled(e);
      return {
        user: {
          id: `usr-${Date.now()}`,
          fullName: `Citizen ${phone.slice(-4)}`,
          phone,
          role: 'patient',
        },
        accessToken: `demo-jwt-patient-${Date.now()}`,
      };
    }
  },

  /**
   * Register a new patient
   * @param {Object} data - Full patient registration payload
   */
  registerPatient: async (data) => {
    try {
      const res = await axiosClient.post('/patients', data);
      return res.data;
    } catch (e) {
      assertDemoDataEnabled(e);
      return {
        success: true,
        data: {
          ...DEFAULT_MOCK_PATIENT,
          _id: `pat-${Date.now()}`,
          patientCode: `AD-GMD-${Math.floor(10000 + Math.random() * 90000)}`,
          demographics: { ...DEFAULT_MOCK_PATIENT.demographics, name: data.demographics?.name || 'Pangi Nani' },
        },
      };
    }
  },

  /**
   * Get patient details by MongoDB ID or patientCode (e.g. AD-GMAD-2026-0001)
   * @param {string} id - Patient ID or code
   */
  getPatientById: async (id) => {
    try {
      const res = await axiosClient.get(`/patients/${id}`);
      return res.data?.data || res.data;
    } catch (e) {
      assertDemoDataEnabled(e);
      return {
        ...DEFAULT_MOCK_PATIENT,
        _id: id || 'pat-001',
      };
    }
  },

  /**
   * Update patient details
   * @param {string} id - Patient ID
   * @param {Object} data - Fields to update
   */
  updatePatient: async (id, data) => {
    const res = await axiosClient.put(`/patients/${id}`, data);
    return res.data;
  },

  /**
   * Generate or retrieve patient pure identifier QR code
   * @param {string} id - Patient ID
   */
  getPatientQr: async (id) => {
    try {
      const res = await axiosClient.get(`/patients/${id}/qr`);
      return res.data;
    } catch (e) {
      assertDemoDataEnabled(e);
      return {
        success: true,
        patientId: id || 'pat-001',
        qrDataUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect width="160" height="160" fill="%23f8fafc"/><rect x="20" y="20" width="40" height="40" fill="%230f766e"/><rect x="100" y="20" width="40" height="40" fill="%230f766e"/><rect x="20" y="100" width="40" height="40" fill="%230f766e"/><rect x="80" y="80" width="30" height="30" fill="%230f766e"/><text x="80" y="150" font-size="10" text-anchor="middle" fill="%23334155">AD-GMD-00461</text></svg>',
      };
    }
  },

  /**
   * Get patient longitudinal version history (audit trail)
   * @param {string} id - Patient ID
   */
  getPatientVersions: async (id) => {
    try {
      const res = await axiosClient.get(`/patients/${id}/versions`);
      return res.data;
    } catch (e) {
      assertDemoDataEnabled(e);
      return {
        versions: [
          {
            version: 2,
            timestamp: new Date().toISOString(),
            changedBy: 'Dr. K. Srinivas (PHC G. Madugula)',
            changeSummary: 'Recorded high-risk screening, oral lesion photo, and urgent KGH oncology referral',
          },
          {
            version: 1,
            timestamp: '2026-11-01T09:30:00Z',
            changedBy: 'Kumari Lakshmi (VHW/ASHA)',
            changeSummary: 'Initial patient demographic intake & informed screening consent',
          },
        ],
      };
    }
  },

  /**
   * Get patient longitudinal event timeline
   * @param {string} id - Patient ID
   */
  getPatientTimeline: async (id) => {
    try {
      const res = await axiosClient.get(`/patients/${id}/timeline`);
      return res.data;
    } catch (e) {
      return {
        timeline: [
          {
            id: 'evt-001',
            type: 'REGISTRATION',
            date: '2026-11-01T09:30:00Z',
            title: 'Patient Intake & Consent',
            description: 'Registered at Nurmati Habitation by ASHA Kumari Lakshmi. Verified informed consent recorded in Telugu.',
          },
          {
            id: 'evt-002',
            type: 'SCREENING',
            date: '2026-11-01T10:15:00Z',
            title: 'Oral Mucosa Screening',
            description: '3 clear anatomical photographs captured. AI triage flag: SUSPICIOUS_FOR_CLINICAL_REVIEW (92% confidence).',
          },
          {
            id: 'evt-003',
            type: 'MO_REVIEW',
            date: '2026-11-02T11:00:00Z',
            title: 'PHC Medical Officer Review',
            description: 'Dr. K. Srinivas reviewed oral photographs and confirmed suspected leukoplakic plaque. Urgent oncology referral issued.',
          },
          {
            id: 'evt-004',
            type: 'TELECONSULTATION',
            date: new Date().toISOString(),
            title: 'Telemedicine Consultation Booked',
            description: 'Specialist video consultation with Dr. A. K. Rao (KGH Surgical Oncology). Ready to connect.',
          },
        ],
      };
    }
  },

  /**
   * Record updated or additional consent
   * @param {string} id - Patient ID
   * @param {Object} consentData - { purpose, language, version, givenBy, guardianName }
   */
  recordConsent: async (id, consentData) => {
    const res = await axiosClient.post(`/patients/${id}/consent`, consentData);
    return res.data;
  },

  /**
   * Withdraw consent
   * @param {string} id - Patient ID
   * @param {Object} data - { purpose, reason }
   */
  withdrawConsent: async (id, data) => {
    const res = await axiosClient.post(`/patients/${id}/consent/withdraw`, data);
    return res.data;
  },

  /**
   * Upload a medical report for a patient
   * @param {string} id - Patient ID
   * @param {Object} reportData - { title, reportType, fileUrl, notes, sharedWithDoctor }
   */
  uploadReport: async (id, reportData) => {
    const res = await axiosClient.post(`/patients/${id}/reports`, reportData);
    return res.data;
  },

  /**
   * Toggle report sharing permission with doctor
   * @param {string} id - Patient ID
   * @param {string} reportId - Report ID
   * @param {boolean} sharedWithDoctor - Whether shared
   */
  toggleReportSharing: async (id, reportId, sharedWithDoctor) => {
    const res = await axiosClient.patch(`/patients/${id}/reports/${reportId}/share`, { sharedWithDoctor });
    return res.data;
  },

  /**
   * Get all medical reports for a patient (filtered by sharing consent if doctor)
   * @param {string} id - Patient ID
   */
  getPatientReports: async (id) => {
    const res = await axiosClient.get(`/patients/${id}/reports`);
    return res.data;
  },
};

export default patientApi;
