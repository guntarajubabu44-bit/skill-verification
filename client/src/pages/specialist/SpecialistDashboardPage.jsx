import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Stethoscope,
  Video,
  Calendar,
  Clock,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  FileText,
  ShieldAlert,
  ArrowRight,
  Filter,
  Users,
  Search,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import AvailabilityManager from '../../components/specialist/AvailabilityManager.jsx';
import AppointmentBookingModal from '../../components/specialist/AppointmentBookingModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { MOCK_ASSIGNED_CASES, MOCK_SLOTS } from '../../api/telemedicineApi.js';

export const SpecialistDashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Role Guard Check: Only Specialist or Admin
  const isAuthorizedRole = !user || user.role === 'specialist' || user.role === 'admin';

  const [activeTab, setActiveTab] = useState('assigned_cases'); // 'assigned_cases', 'availability', 'history'
  const [assignedCases] = useState(MOCK_ASSIGNED_CASES);
  const [slots, setSlots] = useState(MOCK_SLOTS);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedCaseForBooking, setSelectedCaseForBooking] = useState(null);

  if (!isAuthorizedRole) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Access Restricted: Specialist Oncologist Portal
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Only authorized Head & Neck Surgical Oncologists, Radiation Oncologists, or Administrators can access the tertiary referral workspace.
        </p>
        <Button type="button" variant="outline" size="md" onClick={() => navigate('/')}>
          Return Home
        </Button>
      </div>
    );
  }

  const handleStartConsultation = (appointmentId) => {
    navigate(`/specialist/consultation/${appointmentId}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28">
      {/* Top Protocol Notice */}
      <DisclaimerBanner variant="clinical" />

      {/* Specialist Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider">
              Tertiary Cancer Care Portal
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              టెర్షియరీ ఆంకాలజీ నిపుణుల డ్యాష్‌బోర్డ్
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Specialist Tele-Oncology Workspace
          </h1>
          <p className="text-xs text-slate-500">
            Clinician: <strong>{user?.fullName || 'Dr. A. K. Rao, MS, MCh (Surgical Oncology)'}</strong> • Affiliation:{' '}
            <strong>King George Hospital (KGH) Visakhapatnam</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => {
              setSelectedCaseForBooking(assignedCases[0]);
              setIsBookingModalOpen(true);
            }}
            leftIcon={<Calendar className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            Book Teleconsult Slot
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-white border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Assigned Cases</span>
          <span className="text-2xl font-black text-slate-900 mt-1 block">14</span>
          <span className="text-[11px] text-teal-600 font-medium">From ITDA Paderu PHCs</span>
        </Card>

        <Card className="p-4 bg-white border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Today's Teleconsults</span>
          <span className="text-2xl font-black text-blue-600 mt-1 block">
            {assignedCases.length}
          </span>
          <span className="text-[11px] text-blue-700 font-medium">Live WebRTC Queue</span>
        </Card>

        <Card className="p-4 bg-white border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Pending Biopsy Reviews</span>
          <span className="text-2xl font-black text-amber-600 mt-1 block">6</span>
          <span className="text-[11px] text-amber-700 font-medium">Histopathology Pending</span>
        </Card>

        <Card className="p-4 bg-white border-slate-200">
          <span className="text-xs font-semibold text-slate-500 block">Weekly Open Slots</span>
          <span className="text-2xl font-black text-emerald-600 mt-1 block">
            {slots.filter((s) => s.status === 'available').length}
          </span>
          <span className="text-[11px] text-emerald-700 font-medium">Available on Roster</span>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-4 text-xs font-bold">
        <button
          type="button"
          onClick={() => setActiveTab('assigned_cases')}
          className={`py-3 px-2 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'assigned_cases'
              ? 'border-brand-teal text-brand-teal'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Assigned Cases & Teleconsults ({assignedCases.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('availability')}
          className={`py-3 px-2 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'availability'
              ? 'border-brand-teal text-brand-teal'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Availability & Slot Roster</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`py-3 px-2 border-b-2 transition-all flex items-center gap-2 ${
            activeTab === 'history'
              ? 'border-brand-teal text-brand-teal'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Completed Consultations History</span>
        </button>
      </div>

      {/* TAB 1: ASSIGNED CASES & SCHEDULED TELECONSULTS */}
      {activeTab === 'assigned_cases' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Assigned Specialist Consultation Queue
            </h2>
            <span className="text-xs text-slate-500">
              High-priority referrals awaiting specialist video evaluation
            </span>
          </div>

          <div className="space-y-4">
            {assignedCases.map((item) => {
              const start = new Date(item.scheduledStart);
              const isUrgent = item.screening?.priorityHint === 'urgent';

              return (
                <Card
                  key={item.appointmentId}
                  data-testid={`assigned-case-${item.appointmentId}`}
                  className="p-5 bg-white border-slate-200 hover:border-slate-300 transition-all space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                          {item.patient?.patientCode}
                        </span>
                        <Badge variant={isUrgent ? 'danger' : 'warning'} size="sm">
                          {isUrgent ? 'Urgent Oncology Case' : 'Semi-Urgent'}
                        </Badge>
                        <span className="text-xs text-slate-500 font-mono">
                          Appt: {item.appointmentCode}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {item.patient?.name} ({item.patient?.approxAgeYears} Yrs • {item.patient?.sex})
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          Village: {item.patient?.village}, Mandal: {item.patient?.mandal} • PHC:{' '}
                          <strong>{item.patient?.phc}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end gap-1.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                        <Clock className="w-4 h-4 text-teal-600" />
                        <span>
                          {start.toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}{' '}
                          at {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        onClick={() => handleStartConsultation(item.appointmentId)}
                        leftIcon={<Video className="w-4 h-4" />}
                        className="shadow-sm bg-blue-600 hover:bg-blue-700 min-h-[44px]"
                      >
                        Start Teleconsultation
                      </Button>
                    </div>
                  </div>

                  {/* Medical Officer Clinical Findings & Symptoms */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                    <div className="space-y-1">
                      <span className="font-bold text-slate-700 block">PHC Medical Officer Findings:</span>
                      <p className="text-slate-600 leading-relaxed">
                        {item.screening?.moFindings}
                      </p>
                      <span className="text-[11px] text-slate-400 block pt-1">
                        Reviewing MO: {item.screening?.moReviewer}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <span className="font-bold text-slate-700 block">Substance Exposure & Symptoms:</span>
                      <p className="text-slate-600">{item.screening?.exposureHistory}</p>
                      <div className="pt-1 flex flex-wrap gap-1">
                        {item.screening?.symptomsSnapshot?.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 text-[11px]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: AVAILABILITY & SLOTS CALENDAR */}
      {activeTab === 'availability' && (
        <AvailabilityManager
          initialSlots={slots}
          onCreateSlot={(newSlot) => setSlots((prev) => [...prev, newSlot])}
          onDeleteSlot={(slotId) => setSlots((prev) => prev.filter((s) => s._id !== slotId))}
        />
      )}

      {/* TAB 3: CONSULTATION HISTORY */}
      {activeTab === 'history' && (
        <Card className="p-8 text-center text-slate-400 bg-white border-slate-200 space-y-2">
          <FileText className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">Archived Consultation Outcomes</p>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            All signed teleconsultation outcomes and biopsy recommendations are permanently archived with SHA-256 cryptographic signatures.
          </p>
        </Card>
      )}

      {/* Appointment Booking Modal */}
      {selectedCaseForBooking && (
        <AppointmentBookingModal
          isOpen={isBookingModalOpen}
          onClose={() => {
            setIsBookingModalOpen(false);
            setSelectedCaseForBooking(null);
          }}
          patient={{
            patientId: selectedCaseForBooking.patient?.patientId,
            patientCode: selectedCaseForBooking.patient?.patientCode,
            name: selectedCaseForBooking.patient?.name,
            screeningId: selectedCaseForBooking.screening?.screeningId,
          }}
          initialSlots={slots}
        />
      )}
    </div>
  );
};

export default SpecialistDashboardPage;
