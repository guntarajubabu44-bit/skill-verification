import React, { useState } from 'react';
import {
  GitFork,
  Clock,
  AlertTriangle,
  Flame,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import Card from '../common/Card.jsx';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { navigatorApi } from '../../api/navigatorApi.js';
import { useToast } from '../common/Toast.jsx';

export const PATHWAY_STAGES = [
  'Primary Screening',
  'PHC Clinical Review',
  'Specialist Assessment',
  'Biopsy / Investigation',
  'Clinical Conclusion',
  'Treatment Initiation',
];

export const PatientPathwayCard = ({ patient, onEscalated }) => {
  const { addToast } = useToast();
  const [escalated, setEscalated] = useState(patient?.isEscalated || false);
  const [escalationReason, setEscalationReason] = useState(
    patient?.escalationReason || 'SLA delay exceeded threshold without patient attendance.'
  );
  const [escalating, setEscalating] = useState(false);

  const stuckDays = patient?.stuckDurationDays || 0;
  const isOverdue = stuckDays > 14;
  const isModerate = stuckDays >= 8 && stuckDays <= 14;

  let severityBadgeClass = 'bg-slate-100 text-slate-700 border-slate-200';
  let severityLabel = 'Normal SLA';
  if (isOverdue) {
    severityBadgeClass = 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse font-bold';
    severityLabel = 'Critical SLA Breach (>14 Days)';
  } else if (isModerate) {
    severityBadgeClass = 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
    severityLabel = 'Moderate Delay (8-14 Days)';
  }

  const handleOneTapEscalate = async () => {
    try {
      setEscalating(true);
      await navigatorApi.escalatePatient({
        patientId: patient.patientId || patient._id,
        reason: escalationReason,
        priority: 'critical',
      });
      setEscalated(true);
      addToast('Patient pathway escalated to District Health Officer.', 'warning');
      if (onEscalated) {
        onEscalated(patient.patientId || patient._id);
      }
    } catch (err) {
      addToast('Failed to escalate case.', 'error');
    } finally {
      setEscalating(false);
    }
  };

  return (
    <Card className="p-5 space-y-4 bg-white border-slate-200" data-testid="patient-pathway-card">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <GitFork className="w-5 h-5 text-teal-600" />
            <h3 className="text-sm font-bold text-slate-800">
              Active Care Pathway Tracking
            </h3>
          </div>
          <p className="text-xs text-slate-500 font-telugu">
            కేర్ పాత్‌వే పురోగతి మరియు జాప్యం ట్రాకింగ్
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            data-testid="pathway-stuck-indicator"
            className={`px-3 py-1 rounded-full text-xs border ${severityBadgeClass}`}
          >
            Stuck at: <strong>{patient?.stage}</strong> for {stuckDays} days
          </span>
          {escalated && (
            <Badge variant="danger" size="sm" data-testid="escalated-badge">
              ESCALATED
            </Badge>
          )}
        </div>
      </div>

      {/* Pathway Stage Breadcrumb */}
      <div className="space-y-1.5" data-testid="pathway-stages-progress">
        <span className="text-[11px] font-semibold text-slate-500 block">
          Care Pathway Progression:
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 text-[11px]">
          {PATHWAY_STAGES.map((stg, sIdx) => {
            const isCurrent = patient?.stage?.toLowerCase().includes(stg.toLowerCase().split(' ')[0]);
            return (
              <React.Fragment key={stg}>
                <div
                  className={`px-2.5 py-1 rounded-lg border font-medium whitespace-nowrap ${
                    isCurrent
                      ? isOverdue
                        ? 'bg-rose-50 border-rose-300 text-rose-900 font-bold ring-2 ring-rose-500/20'
                        : isModerate
                        ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold'
                        : 'bg-teal-50 border-teal-300 text-teal-900 font-bold'
                      : 'bg-slate-50 border-slate-200 text-slate-400'
                  }`}
                >
                  {stg}
                </div>
                {sIdx < PATHWAY_STAGES.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Escalation Control Bar */}
      <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-slate-600">
          <Clock className="w-4 h-4 text-slate-400" />
          <span>
            Last Contact Attempt:{' '}
            <strong className="text-slate-800">
              {patient?.lastContactAttempt
                ? new Date(patient.lastContactAttempt).toLocaleDateString()
                : 'None Logged'}
            </strong>{' '}
            (Total Attempts: <span data-testid="contact-attempts-count">{patient?.contactAttemptsCount || 0}</span>)
          </span>
        </div>

        {/* One-Tap Escalate Action */}
        <Button
          size="sm"
          variant="secondary"
          disabled={escalated || escalating}
          onClick={handleOneTapEscalate}
          className={`min-h-[40px] text-xs flex items-center gap-1.5 ${
            escalated
              ? 'bg-slate-200 text-slate-500 border-transparent cursor-not-allowed'
              : 'bg-rose-600 hover:bg-rose-700 text-white border-transparent'
          }`}
          data-testid="one-tap-escalate-btn"
        >
          <Flame className="w-4 h-4" />
          <span>{escalated ? 'Case Escalated' : 'One-Tap Escalate'}</span>
        </Button>
      </div>
    </Card>
  );
};

export default PatientPathwayCard;
