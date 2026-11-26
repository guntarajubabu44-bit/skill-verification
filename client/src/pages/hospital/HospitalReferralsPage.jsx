import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  UserCheck,
  AlertTriangle,
  XCircle,
  FileCheck2,
  Filter,
  Search,
  Printer,
  ChevronRight,
  Shield,
  Phone,
  MapPin,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import ReferralTracker from '../../components/referral/ReferralTracker.jsx';
import ReferralSlipModal from '../../components/referral/ReferralSlipModal.jsx';
import MissedVisitModal from '../../components/referral/MissedVisitModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { MOCK_REFERRALS, referralApi } from '../../api/referralApi.js';

export const HospitalReferralsPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [referrals, setReferrals] = useState(MOCK_REFERRALS);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  // Modals
  const [missedModalOpen, setMissedModalOpen] = useState(false);
  const [selectedReferralForMissed, setSelectedReferralForMissed] = useState(null);

  const [slipModalOpen, setSlipModalOpen] = useState(false);
  const [selectedReferralForSlip, setSelectedReferralForSlip] = useState(null);

  // Hospital Action 1: Confirm / Accept Referral
  const handleAcceptReferral = async (referralId) => {
    try {
      await referralApi.acceptReferral(referralId, {
        designatedHospitalId: 'fac-001',
        assignedSpecialistId: 'usr-spec-001',
      });

      setReferrals((prev) =>
        prev.map((r) =>
          r._id === referralId
            ? {
                ...r,
                status: 'accepted',
                statusHistory: [
                  ...r.statusHistory,
                  {
                    status: 'accepted',
                    at: new Date().toISOString(),
                    note: 'Accepted by KGH Outpatient Oncology Reception Desk.',
                  },
                ],
              }
            : r
        )
      );
      addToast('Referral confirmed and accepted by hospital desk.', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to accept referral.', 'error');
    }
  };

  // Hospital Action 2: Record Attendance
  const handleRecordAttendance = async (referralId) => {
    try {
      await referralApi.recordAttendance(referralId);
      setReferrals((prev) =>
        prev.map((r) =>
          r._id === referralId
            ? {
                ...r,
                status: 'attended',
                statusHistory: [
                  ...r.statusHistory,
                  {
                    status: 'attended',
                    at: new Date().toISOString(),
                    note: 'Patient attendance confirmed at clinic reception.',
                  },
                ],
              }
            : r
        )
      );
      addToast('Patient attendance verified and logged.', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to record attendance.', 'error');
    }
  };

  // Hospital Action 3: Open Missed Visit Modal
  const handleOpenMissedModal = (referral) => {
    setSelectedReferralForMissed(referral);
    setMissedModalOpen(true);
  };

  // Hospital Action 3 Submit: Record Missed Visit
  const handleConfirmMissedVisit = async ({ reasonKey, reasonText }) => {
    if (!selectedReferralForMissed) return;
    try {
      await referralApi.recordMissedVisit(selectedReferralForMissed._id, {
        reason: reasonText,
      });

      setReferrals((prev) =>
        prev.map((r) =>
          r._id === selectedReferralForMissed._id
            ? {
                ...r,
                status: 'missed',
                statusHistory: [
                  ...r.statusHistory,
                  {
                    status: 'missed',
                    at: new Date().toISOString(),
                    note: `Missed visit: ${reasonText}`,
                  },
                ],
              }
            : r
        )
      );
      setMissedModalOpen(false);
      setSelectedReferralForMissed(null);
    } catch (err) {
      addToast(err.message || 'Failed to record missed visit.', 'error');
    }
  };

  // Filter referrals
  const filteredReferrals = referrals.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && r.priority !== priorityFilter) return false;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32">
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider">
              Hospital Reception & Navigation Desk
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              ఆసుపత్రి రిసెప్షన్ మరియు పేషెంట్ నేవిగేషన్
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Tertiary Referral Intake & Attendance Desk
          </h1>
          <p className="text-xs text-slate-500">
            Facility: <strong>King George Hospital (KGH) Visakhapatnam</strong> • Triage Queue Management
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-mono font-bold">
            Total Inflow: {filteredReferrals.length} Cases
          </span>
        </div>
      </div>

      {/* Filters Card */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="space-y-1">
            <label className="font-semibold text-slate-600 block">Referral Status:</label>
            <select
              aria-label="Filter by Referral Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[40px]"
            >
              <option value="all">All Referral Statuses</option>
              <option value="created">Created (Pending Confirmation)</option>
              <option value="accepted">Accepted / In Triage</option>
              <option value="appointment_booked">Appointment Booked</option>
              <option value="attended">Attended (Pending Assessment)</option>
              <option value="assessed">Assessed & Complete</option>
              <option value="missed">Missed Visit</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-600 block">Priority Level:</label>
            <select
              aria-label="Filter by Priority Level"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[40px]"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="routine">Routine</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Hospital Referrals List */}
      <div className="space-y-4">
        {filteredReferrals.length === 0 ? (
          <Card className="p-12 text-center text-slate-400 bg-white space-y-2">
            <CheckCircle2 className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Referrals In Current View</p>
            <p className="text-xs text-slate-400">All referrals matching the filters have been processed.</p>
          </Card>
        ) : (
          filteredReferrals.map((item) => {
            const canAccept = item.status === 'created';
            const canRecordAttendance = item.status === 'appointment_booked' || item.status === 'accepted';
            const canRecordMissed = item.status === 'appointment_booked' || item.status === 'accepted';
            const isCompleted = item.status === 'assessed';

            return (
              <Card
                key={item._id}
                data-testid={`hospital-referral-item-${item._id}`}
                className="p-5 bg-white border-slate-200 shadow-sm space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
                        {item.referralCode}
                      </span>
                      <Badge variant={item.priority === 'urgent' ? 'danger' : 'neutral'} size="sm">
                        {item.priority?.toUpperCase()}
                      </Badge>
                      <span className="text-xs text-slate-500 font-mono">
                        Status: <strong className="text-slate-800 uppercase">{item.status?.toUpperCase()}</strong>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 mt-1">
                      {item.patient?.name} ({item.patient?.approxAgeYears} Yrs • {item.patient?.sex})
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Village: <strong>{item.patient?.village}</strong>, {item.patient?.mandal} • PHC: <strong>{item.fromFacility}</strong>
                      </span>
                    </div>
                  </div>

                  {/* HOSPITAL STAFF ACTION BUTTONS */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Action 1: Confirm / Accept Appointment */}
                    {canAccept && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleAcceptReferral(item._id)}
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        className="min-h-[40px] bg-teal-600 hover:bg-teal-700"
                      >
                        Confirm & Accept Referral
                      </Button>
                    )}

                    {/* Action 2: Record Attendance */}
                    {canRecordAttendance && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => handleRecordAttendance(item._id)}
                        leftIcon={<UserCheck className="w-4 h-4" />}
                        className="min-h-[40px] bg-blue-600 hover:bg-blue-700"
                      >
                        Record Patient Attendance
                      </Button>
                    )}

                    {/* Action 3: Record Missed Visit */}
                    {canRecordMissed && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleOpenMissedModal(item)}
                        leftIcon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
                        className="min-h-[40px] text-amber-800 hover:bg-amber-50"
                      >
                        Record Missed Visit
                      </Button>
                    )}

                    {/* Print Slip */}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedReferralForSlip(item);
                        setSlipModalOpen(true);
                      }}
                      leftIcon={<Printer className="w-4 h-4" />}
                      className="min-h-[40px]"
                    >
                      Print Slip
                    </Button>

                    {/* CRITICAL GUARDRAIL: Referral Complete can NEVER be clicked at creation */}
                    {/* Only specialist assessment can mark completed */}
                    {item.status === 'created' && (
                      <span
                        data-testid="complete-disabled-notice"
                        className="text-[10px] text-slate-400 italic px-2 py-1 rounded bg-slate-100"
                        title="Referral can only be completed after specialist clinical assessment"
                      >
                        Completion locked until clinical assessment
                      </span>
                    )}

                    {isCompleted && (
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Completed & Assessed
                      </span>
                    )}
                  </div>
                </div>

                {/* Status Timeline Embed */}
                <ReferralTracker referral={item} showActions={false} />
              </Card>
            );
          })
        )}
      </div>

      {/* MODALS */}
      <MissedVisitModal
        isOpen={missedModalOpen}
        onClose={() => {
          setMissedModalOpen(false);
          setSelectedReferralForMissed(null);
        }}
        onSubmitMissed={handleConfirmMissedVisit}
        referral={selectedReferralForMissed}
      />

      <ReferralSlipModal
        isOpen={slipModalOpen}
        onClose={() => {
          setSlipModalOpen(false);
          setSelectedReferralForSlip(null);
        }}
        referral={selectedReferralForSlip}
      />
    </div>
  );
};

export default HospitalReferralsPage;
