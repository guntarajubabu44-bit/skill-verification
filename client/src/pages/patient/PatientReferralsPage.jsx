import React, { useState } from 'react';
import {
  Search,
  Filter,
  Building2,
  Stethoscope,
  Calendar,
  Clock,
  Printer,
  Shield,
  MapPin,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import ReferralTracker from '../../components/referral/ReferralTracker.jsx';
import ReferralSlipModal from '../../components/referral/ReferralSlipModal.jsx';
import RescheduleCancelModal from '../../components/referral/RescheduleCancelModal.jsx';
import AppointmentBookingModal from '../../components/specialist/AppointmentBookingModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { MOCK_REFERRALS, MOCK_FACILITIES } from '../../api/referralApi.js';
import { MOCK_SPECIALIST, MOCK_SLOTS } from '../../api/telemedicineApi.js';

export const PatientReferralsPage = () => {
  const { user } = useAuth();

  const [referrals, setReferrals] = useState(MOCK_REFERRALS);
  const [facilities] = useState(MOCK_FACILITIES);

  // Filters
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [mandalFilter, setMandalFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [slipModalOpen, setSlipModalOpen] = useState(false);
  const [selectedReferralForSlip, setSelectedReferralForSlip] = useState(null);

  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [rescheduleMode, setRescheduleMode] = useState('reschedule');
  const [selectedAppointment, setSelectedAppointment] = useState(null);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  // Filter facilities
  const filteredFacilities = facilities.filter((fac) => {
    if (mandalFilter !== 'all' && fac.mandal !== mandalFilter) return false;
    if (specialtyFilter !== 'all' && !fac.specialties.includes(specialtyFilter)) return false;
    if (searchQuery.trim() && !fac.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleOpenSlip = (referral) => {
    setSelectedReferralForSlip(referral);
    setSlipModalOpen(true);
  };

  const handleReschedule = (appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleMode('reschedule');
    setRescheduleModalOpen(true);
  };

  const handleCancel = (appointment) => {
    setSelectedAppointment(appointment);
    setRescheduleMode('cancel');
    setRescheduleModalOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-32">
      <DisclaimerBanner variant="clinical" />

      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
              Patient Care Pathway
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              రోగి రెఫరల్స్ మరియు అపాయింట్‌మెంట్‌ల ట్రాకర్
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            My Appointments & Referral Status
          </h1>
          <p className="text-xs text-slate-500">
            Track secondary and tertiary hospital oncology referrals, review scheduled consultations, and print official slips.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setBookingModalOpen(true)}
          leftIcon={<Calendar className="w-4 h-4" />}
          className="min-h-[44px] shadow-sm"
        >
          Book Specialist Teleconsult
        </Button>
      </div>

      {/* SECTION 1: ACTIVE REFERRAL TRACKERS */}
      <section className="space-y-4">
        <h2 className="text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
          <span>Active Oncology Referrals & Timelines</span>
          <span className="text-xs font-normal text-slate-500 font-mono">
            ({referrals.length} Cases Tracked)
          </span>
        </h2>

        <div className="space-y-6">
          {referrals.map((ref) => (
            <ReferralTracker
              key={ref._id}
              referral={ref}
              onOpenPrintSlip={handleOpenSlip}
              onReschedule={handleReschedule}
              onCancel={handleCancel}
            />
          ))}
        </div>
      </section>

      {/* SECTION 2: SPECIALIST & HOSPITAL SEARCH DIRECTORY */}
      <section data-testid="facilities-directory-section" className="space-y-4 pt-4 border-t border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">
              Tertiary Cancer Care Facilities Directory
            </h2>
            <p className="text-xs text-slate-500">
              Filter empanelled tertiary hospitals and oncology diagnostic facilities across Visakhapatnam and Paderu.
            </p>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <Card className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* Search Input */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 block">Search Hospital Name:</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. King George Hospital..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[40px]"
                />
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
              </div>
            </div>

            {/* Specialty Filter */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 block">Filter by Specialty:</label>
              <select
                aria-label="Filter by Specialty"
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[40px]"
              >
                <option value="all">All Oncology Specialties</option>
                <option value="Head & Neck Surgical Oncology">Head & Neck Surgical Oncology</option>
                <option value="Radiation Oncology">Radiation Oncology</option>
                <option value="Maxillofacial Surgery">Maxillofacial Surgery</option>
                <option value="Oral Medicine & Radiology">Oral Medicine & Radiology</option>
              </select>
            </div>

            {/* Distance / Mandal Filter */}
            <div className="space-y-1">
              <label className="font-semibold text-slate-600 block">Distance / Agency Mandal:</label>
              <select
                aria-label="Filter by Mandal"
                value={mandalFilter}
                onChange={(e) => setMandalFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[40px]"
              >
                <option value="all">All Mandals & Districts</option>
                <option value="Paderu">Paderu Agency Tract (~28km)</option>
                <option value="Chintapalli">Chintapalli Agency (~42km)</option>
                <option value="Visakhapatnam Urban">Visakhapatnam City (~95km)</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Facilities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredFacilities.map((fac) => (
            <Card key={fac._id} className="p-5 bg-white border-slate-200 hover:border-slate-300 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 block text-sm">{fac.name}</span>
                  <div className="flex items-center gap-1 text-slate-500 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span>
                      {fac.mandal} • {fac.distanceKm} km away
                    </span>
                  </div>
                </div>
                <Badge variant="neutral" size="sm">
                  {fac.facilityType?.replace(/_/g, ' ')}
                </Badge>
              </div>

              <div className="space-y-1 text-xs">
                <span className="font-semibold text-slate-700 block">Key Oncology Services:</span>
                <div className="flex flex-wrap gap-1">
                  {fac.specialties.map((s, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  Available Beds: <strong>{fac.availableBeds}</strong>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setBookingModalOpen(true)}
                  className="min-h-[36px]"
                >
                  Book Visit
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* MODALS */}
      <ReferralSlipModal
        isOpen={slipModalOpen}
        onClose={() => {
          setSlipModalOpen(false);
          setSelectedReferralForSlip(null);
        }}
        referral={selectedReferralForSlip}
      />

      <RescheduleCancelModal
        isOpen={rescheduleModalOpen}
        onClose={() => {
          setRescheduleModalOpen(false);
          setSelectedAppointment(null);
        }}
        mode={rescheduleMode}
        appointment={selectedAppointment}
      />

      <AppointmentBookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        patient={{
          patientId: user?.id || 'pat-001',
          patientCode: 'AD-GMAD-2026-0042',
          name: user?.fullName || 'Korra Devudu',
        }}
        specialist={MOCK_SPECIALIST}
        initialSlots={MOCK_SLOTS}
      />
    </div>
  );
};

export default PatientReferralsPage;
