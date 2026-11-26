import axiosClient from './axiosClient.js';
import { assertDemoDataEnabled } from '../config/dataMode.js';

export const MOCK_FACILITIES = [
  {
    _id: 'fac-001',
    name: 'King George Hospital (KGH) Visakhapatnam',
    facilityType: 'tertiary_cancer_center',
    mandal: 'Visakhapatnam Urban',
    district: 'Visakhapatnam',
    distanceKm: 95,
    specialties: ['Head & Neck Surgical Oncology', 'Radiation Oncology', 'Maxillofacial Surgery'],
    availableBeds: 24,
  },
  {
    _id: 'fac-002',
    name: 'District Hospital Paderu',
    facilityType: 'district_hospital',
    mandal: 'Paderu',
    district: 'Alluri Sitharama Raju',
    distanceKm: 28,
    specialties: ['Oral Medicine & Radiology', 'General Surgery', 'ENT'],
    availableBeds: 12,
  },
  {
    _id: 'fac-003',
    name: 'Community Health Center (CHC) Chintapalli',
    facilityType: 'community_health_center',
    mandal: 'Chintapalli',
    district: 'Alluri Sitharama Raju',
    distanceKm: 42,
    specialties: ['Dental Surgery', 'Primary Care Triage'],
    availableBeds: 6,
  },
];

export const MOCK_REFERRALS = [
  {
    _id: 'ref-001',
    referralCode: 'REF-2026-8812',
    patient: {
      patientId: 'pat-001',
      patientCode: 'AD-GMAD-2026-0042',
      name: 'Pangi Nani',
      approxAgeYears: 23,
      sex: 'male',
      village: 'Nurmati',
      mandal: 'G. Madugula',
      contactNumber: '94401XXXXX',
    },
    designatedHospital: {
      _id: 'fac-001',
      name: 'King George Hospital (KGH) Visakhapatnam',
      mandal: 'Visakhapatnam Urban',
    },
    assignedSpecialist: {
      _id: 'usr-spec-001',
      fullName: 'Dr. A. K. Rao, MS, MCh',
      specialty: 'Head & Neck Surgical Oncology',
    },
    fromFacility: 'PHC G. Madugula',
    specialty: 'Head & Neck Surgical Oncology',
    priority: 'urgent',
    reasonText: 'Urgent evaluation for non-scrapable leukoplakic plaque with trismus.',
    status: 'created', // created, accepted, appointment_booked, attended, assessed, missed, cancelled
    createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    isEscalated: false,
    statusHistory: [
      {
        status: 'created',
        at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
        note: 'Referral originated from PHC G. Madugula by Dr. V. S. Ramana.',
      },
    ],
    appointment: null,
  },
  {
    _id: 'ref-002',
    referralCode: 'REF-2026-8813',
    patient: {
      patientId: 'pat-002',
      patientCode: 'AD-GMAD-2026-0043',
      name: 'Pangi Somamma',
      approxAgeYears: 52,
      sex: 'female',
      village: 'G. Madugula',
      mandal: 'G. Madugula',
      contactNumber: '94402XXXXX',
    },
    designatedHospital: {
      _id: 'fac-001',
      name: 'King George Hospital (KGH) Visakhapatnam',
      mandal: 'Visakhapatnam Urban',
    },
    assignedSpecialist: {
      _id: 'usr-spec-001',
      fullName: 'Dr. A. K. Rao, MS, MCh',
      specialty: 'Head & Neck Surgical Oncology',
    },
    fromFacility: 'PHC G. Madugula',
    specialty: 'Oral Medicine & Radiology',
    priority: 'routine',
    reasonText: 'Smokers palate with palatal erythema.',
    status: 'appointment_booked',
    createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    isEscalated: false,
    statusHistory: [
      {
        status: 'created',
        at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        note: 'Referral created by PHC MO.',
      },
      {
        status: 'accepted',
        at: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
        note: 'Accepted by KGH Oncology Desk.',
      },
      {
        status: 'appointment_booked',
        at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        note: 'Teleconsultation booked for slot #2.',
      },
    ],
    appointment: {
      appointmentId: 'apt-002',
      appointmentCode: 'APT-2026-9042',
      scheduledStart: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
      scheduledEnd: new Date(Date.now() + 24.5 * 60 * 60 * 1000).toISOString(),
      type: 'video',
    },
  },
];

export const referralApi = {
  // 1. Facilities search
  searchFacilities: async ({ mandal, specialty, search } = {}) => {
    try {
      const response = await axiosClient.get('/referrals/facilities', {
        params: { mandal, specialty, search },
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return MOCK_FACILITIES;
    }
  },

  // 2. Transition referral state
  transitionStatus: async (referralId, { newStatus, note, outcomeId }) => {
    try {
      const response = await axiosClient.patch(`/referrals/${referralId}/status`, {
        status: newStatus,
        note,
        outcomeId,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { status: newStatus };
    }
  },

  // 3. Hospital action: Accept referral
  acceptReferral: async (referralId, { designatedHospitalId, assignedSpecialistId }) => {
    try {
      const response = await axiosClient.post(`/referrals/${referralId}/accept`, {
        designatedHospitalId,
        assignedSpecialistId,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { status: 'accepted' };
    }
  },

  // 4. Hospital action: Record Attendance
  recordAttendance: async (referralId, { attendedAt } = {}) => {
    try {
      const response = await axiosClient.post(`/referrals/${referralId}/attendance`, {
        attendedAt: attendedAt || new Date().toISOString(),
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { status: 'attended' };
    }
  },

  // 5. Hospital action: Record Missed Visit
  recordMissedVisit: async (referralId, { reason }) => {
    try {
      const response = await axiosClient.post(`/referrals/${referralId}/missed`, {
        reason,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { status: 'missed' };
    }
  },

  // 6. Reschedule Appointment (> 4 hours before)
  rescheduleAppointment: async (appointmentId, { newSlotId }) => {
    try {
      const response = await axiosClient.post(`/referrals/appointments/${appointmentId}/reschedule`, {
        newSlotId,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { appointmentId, newSlotId, status: 'scheduled' };
    }
  },

  // 7. Cancel Appointment (> 4 hours before)
  cancelAppointment: async (appointmentId, { reason }) => {
    try {
      const response = await axiosClient.post(`/referrals/appointments/${appointmentId}/cancel`, {
        reason,
      });
      return response.data?.data || response.data;
    } catch (err) {
      assertDemoDataEnabled(err);
      return { appointmentId, status: 'cancelled' };
    }
  },

  // 8. Bilingual Referral Slip
  getReferralSlip: async (referralId) => {
    const response = await axiosClient.get(`/referrals/${referralId}/slip`);
    return response.data?.data || response.data;
  },
};

export default referralApi;
