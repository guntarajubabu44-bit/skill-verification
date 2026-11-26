import React from 'react';
import {
  FileText,
  Building2,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Printer,
  ChevronRight,
  Shield,
  Activity,
} from 'lucide-react';

import Card from '../common/Card.jsx';
import Badge from '../common/Badge.jsx';
import Button from '../common/Button.jsx';

export const REFERRAL_STAGES = [
  { key: 'created', label: 'Referral Created', labelTe: 'రెఫరల్ ప్రారంభించబడింది' },
  { key: 'accepted', label: 'Accepted by Hospital', labelTe: 'ఆసుపత్రి ఆమోదించింది' },
  { key: 'appointment_booked', label: 'Slot Booked', labelTe: 'అపాయింట్‌మెంట్ ఖరారైంది' },
  { key: 'attended', label: 'Patient Attended', labelTe: 'రోగి హాజరయ్యారు' },
  { key: 'assessed', label: 'Specialist Assessed (Complete)', labelTe: 'నిపుణుల తుది పరిశీలన' },
];

export const ReferralTracker = ({
  referral,
  onOpenPrintSlip,
  onReschedule,
  onCancel,
  showActions = true,
}) => {
  if (!referral) return null;

  const currentStatus = referral.status;
  const isComplete = currentStatus === 'assessed';
  const isMissed = currentStatus === 'missed';
  const isCancelled = currentStatus === 'cancelled';

  // Get index of current stage in standard progression
  const stageKeys = REFERRAL_STAGES.map((s) => s.key);
  const currentStageIndex = stageKeys.indexOf(currentStatus);

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'emergency':
        return <Badge variant="danger" size="sm">Emergency Priority</Badge>;
      case 'urgent':
        return <Badge variant="danger" size="sm">Urgent Priority</Badge>;
      default:
        return <Badge variant="neutral" size="sm">Routine Priority</Badge>;
    }
  };

  return (
    <Card
      data-testid={`referral-tracker-${referral._id}`}
      className="p-6 bg-white border-slate-200 shadow-sm space-y-6 rounded-3xl"
    >
      {/* Top Header & Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
              {referral.referralCode}
            </span>
            {getPriorityBadge(referral.priority)}
            {isMissed && <Badge variant="warning" size="sm">Missed Visit</Badge>}
            {isCancelled && <Badge variant="danger" size="sm">Cancelled</Badge>}
          </div>

          <h3 className="text-lg font-bold text-slate-900 mt-1">
            {referral.patient?.name} ({referral.patient?.approxAgeYears} Yrs • {referral.patient?.sex})
          </h3>
          <p className="text-xs text-slate-500 font-mono">
            Patient Code: {referral.patient?.patientCode} • Village: {referral.patient?.village}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenPrintSlip && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenPrintSlip(referral)}
              leftIcon={<Printer className="w-4 h-4" />}
              className="min-h-[40px]"
            >
              Print Referral Slip
            </Button>
          )}

          {referral.appointment && showActions && !isComplete && !isCancelled && (
            <>
              {onReschedule && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onReschedule(referral.appointment)}
                  className="min-h-[40px]"
                >
                  Reschedule
                </Button>
              )}
              {onCancel && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onCancel(referral.appointment)}
                  className="text-red-600 hover:bg-red-50 min-h-[40px]"
                >
                  Cancel
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Referral Clinical Details Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
        <div>
          <span className="text-slate-400 font-semibold block">Designated Hospital:</span>
          <span className="font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
            <Building2 className="w-4 h-4 text-teal-600 shrink-0" />
            <span>{referral.designatedHospital?.name || 'King George Hospital (KGH) Visakhapatnam'}</span>
          </span>
        </div>

        <div>
          <span className="text-slate-400 font-semibold block">Assigned Oncology Specialist:</span>
          <span className="font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
            <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
            <span>{referral.assignedSpecialist?.fullName || 'Dr. A. K. Rao, MS, MCh'}</span>
          </span>
          <span className="text-[11px] text-slate-500 block">{referral.specialty}</span>
        </div>

        <div>
          <span className="text-slate-400 font-semibold block">Referral Origination & Reason:</span>
          <span className="font-medium text-slate-800 block mt-0.5">{referral.fromFacility}</span>
          <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{referral.reasonText}</p>
        </div>
      </div>

      {/* REFERRAL STATUS TIMELINE (Non-Negotiable Guardrail: Complete ONLY after Specialist Assessment) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-teal-600" />
            <span>Referral Status Timeline / రెఫరల్ పురోగతి:</span>
          </span>
          <span className="text-xs font-mono font-bold text-slate-500">
            Current: <strong className="text-teal-700 uppercase">{currentStatus}</strong>
          </span>
        </div>

        {/* Multi-step progress bar */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          {REFERRAL_STAGES.map((stage, idx) => {
            const isPassed = currentStageIndex >= idx;
            const isCurrent = currentStageIndex === idx;

            return (
              <div
                key={stage.key}
                data-testid={`timeline-step-${stage.key}`}
                className={`p-3 rounded-xl border text-xs flex flex-col justify-between transition-all min-h-[70px] ${
                  isCurrent
                    ? 'border-teal-600 bg-teal-50/70 font-bold text-teal-900 ring-2 ring-teal-500/30'
                    : isPassed
                    ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-400 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase">Step {idx + 1}</span>
                  {isPassed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Clock className="w-4 h-4 text-slate-300" />
                  )}
                </div>

                <div className="mt-1">
                  <span className="block font-bold leading-tight">{stage.label}</span>
                  <span className="block text-[10px] font-telugu opacity-80 mt-0.5">{stage.labelTe}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Milestone Note if Completed */}
        {isComplete && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Referral Complete:</strong> Patient has attended specialist teleconsultation/visit and authoritative clinical assessment is signed.
            </span>
          </div>
        )}
      </div>
    </Card>
  );
};

export default ReferralTracker;
