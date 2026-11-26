import axiosClient from './axiosClient.js';
import { assertDemoDataEnabled } from '../config/dataMode.js';

// Default mock specialist data for development & testing
export const MOCK_SPECIALIST = {
  _id: 'usr-spec-001',
  fullName: 'Dr. A. K. Rao, MS, MCh',
  specialty: 'Head & Neck Surgical Oncology',
  hospital: 'King George Hospital (KGH) Visakhapatnam',
  registrationNumber: 'APMC/2012/31904',
  role: 'specialist',
};

// Default mock assigned cases
export const MOCK_ASSIGNED_CASES = [
  {
    appointmentId: 'apt-tele-001',
    appointmentCode: 'APT-2026-9041',
    status: 'scheduled',
    scheduledStart: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // in 10 mins (within 30m window)
    scheduledEnd: new Date(Date.now() + 40 * 60 * 1000).toISOString(),
    type: 'video',
    patient: {
      patientId: 'pat-001',
      patientCode: 'AD-GMAD-2026-0042',
      name: 'Pangi Nani',
      approxAgeYears: 23,
      sex: 'male',
      village: 'Nurmati',
      mandal: 'G. Madugula',
      phc: 'PHC G. Madugula',
    },
    screening: {
      screeningId: '6735e1234567890abcdef042',
      priorityHint: 'urgent',
      symptomsSnapshot: ['Leukoplakic plaque right cheek mucosa (>45 days)', 'Trismus (30mm)'],
      exposureHistory: 'Khaini chewing 5 yrs',
      moFindings: 'Homogeneous non-scrapable plaque (2.5cm) with indurated margin on right buccal mucosa.',
      moDecision: 'Biopsy Recommended (Urgent KGH Oncology Referral)',
      moReviewer: 'Dr. V. S. Ramana, MD (PHC G. Madugula)',
    },
    videoRoom: {
      roomName: 'ad-tele-pangi-0042',
      domain: 'meet.jit.si',
      recordingEnabled: false,
    },
  },
  {
    appointmentId: 'apt-tele-002',
    appointmentCode: 'APT-2026-9042',
    status: 'scheduled',
    scheduledStart: new Date(Date.now() + 120 * 60 * 1000).toISOString(), // in 2 hours
    scheduledEnd: new Date(Date.now() + 150 * 60 * 1000).toISOString(),
    type: 'video',
    patient: {
      patientId: 'pat-002',
      patientCode: 'AD-GMAD-2026-0043',
      name: 'Pangi Somamma',
      approxAgeYears: 52,
      sex: 'female',
      village: 'G. Madugula',
      mandal: 'G. Madugula',
      phc: 'PHC G. Madugula',
    },
    screening: {
      screeningId: '6735e1234567890abcdef043',
      priorityHint: 'soon',
      symptomsSnapshot: ['Burning sensation on eating spicy food', 'Erythematous palate'],
      exposureHistory: 'Areca nut and betel leaf daily',
      moFindings: 'Smoker palate with mucosal erythema. No ulceration.',
      moDecision: 'Routine Monitoring & Cessation Support',
      moReviewer: 'Dr. V. S. Ramana, MD',
    },
    videoRoom: {
      roomName: 'ad-tele-pangi-0043',
      domain: 'meet.jit.si',
      recordingEnabled: false,
    },
  },
];

// Default mock slots
export const MOCK_SLOTS = [
  {
    _id: 'slot-001',
    specialistId: 'usr-spec-001',
    startTime: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // +30m
    endTime: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    status: 'available',
    isDeleted: false,
  },
  {
    _id: 'slot-002',
    specialistId: 'usr-spec-001',
    startTime: new Date(Date.now() + 90 * 60 * 1000).toISOString(), // +90m
    endTime: new Date(Date.now() + 120 * 60 * 1000).toISOString(),
    status: 'available',
    isDeleted: false,
  },
  {
    _id: 'slot-003',
    specialistId: 'usr-spec-001',
    startTime: new Date(Date.now() + 150 * 60 * 1000).toISOString(), // +150m
    endTime: new Date(Date.now() + 180 * 60 * 1000).toISOString(),
    status: 'booked',
    isDeleted: false,
  },
  {
    _id: 'slot-past-001',
    specialistId: 'usr-spec-001',
    startTime: new Date(Date.now() - 120 * 60 * 1000).toISOString(), // -2 hours
    endTime: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    status: 'available',
    isDeleted: false,
  },
];

export const telemedicineApi = {
  // 1. Get assigned cases & pending consultation requests
  getAssignedCases: async (specialistId) => {
    try {
      const response = await axiosClient.get('/telemedicine/specialist/assigned-cases', {
        params: { specialistId },
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      // Fallback to local mock data
      return {
        scheduledAppointments: MOCK_ASSIGNED_CASES,
        pendingRequests: [],
      };
    }
  },

  // 2. List specialist availability slots
  listSlots: async ({ specialistId, fromDate, toDate } = {}) => {
    try {
      const response = await axiosClient.get('/telemedicine/specialist/slots', {
        params: { specialistId, fromDate, toDate },
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return MOCK_SLOTS;
    }
  },

  // 3. Create a new availability slot
  createSlot: async ({ startTime, endTime, facilityId }) => {
    try {
      const response = await axiosClient.post('/telemedicine/specialist/slots', {
        startTime,
        endTime,
        facilityId,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        _id: `slot-${Date.now()}`,
        specialistId: 'usr-spec-001',
        startTime,
        endTime,
        status: 'available',
        isDeleted: false,
      };
    }
  },

  // 4. Atomic Slot Booking (claims slot)
  bookAppointment: async ({ slotId, patientId, screeningId, referralId, type = 'video', notes }) => {
    const response = await axiosClient.post('/telemedicine/appointments/book', {
      slotId,
      patientId,
      screeningId,
      referralId,
      type,
      notes,
    });
    return response.data?.data || response.data;
  },

  // 5. Short-lived Video Room Token Generation
  getVideoToken: async (appointmentId) => {
    try {
      const response = await axiosClient.get(`/telemedicine/appointments/${appointmentId}/video-token`);
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        roomToken: `demo-token-${appointmentId}-${Date.now()}`,
        roomName: 'ad-tele-pangi-0042',
        domain: 'meet.jit.si',
        expiresInSeconds: 3600,
      };
    }
  },

  // 6. Record Post-Call Consultation Outcome
  recordOutcome: async (appointmentId, outcomeData) => {
    try {
      const response = await axiosClient.post(`/telemedicine/appointments/${appointmentId}/outcome`, outcomeData);
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return {
        success: true,
        data: {
          appointmentId,
          ...outcomeData,
          recordedAt: new Date().toISOString(),
        },
      };
    }
  },
};

export default telemedicineApi;
