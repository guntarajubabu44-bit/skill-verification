import React from 'react';
import {
  FileText,
  Calendar,
  FlaskConical,
  Clock,
  FileCheck,
  Stethoscope,
  ArrowRightCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import Badge from '../common/Badge.jsx';
import Button from '../common/Button.jsx';
import { PIPELINE_STAGES, ALLOWED_TRANSITIONS } from '../../api/investigationApi.js';

export const STAGE_ICONS = {
  advised: FileText,
  scheduled: Calendar,
  sample_collected: FlaskConical,
  report_pending: Clock,
  report_received: FileCheck,
  clinician_reviewed: Stethoscope,
  next_action: ArrowRightCircle,
};

export const normalizeStatus = (status) => {
  if (status === 'performed') return 'sample_collected';
  return status;
};

export const InvestigationPipeline = ({
  currentStatus = 'advised',
  userRole = 'specialist',
  onTransitionStatus,
  onOpenUpload,
  onOpenReview,
  disabled = false,
}) => {
  const normalized = normalizeStatus(currentStatus);
  const currentStageIndex = PIPELINE_STAGES.findIndex((s) => s.id === normalized);

  const allowedNextStatuses = ALLOWED_TRANSITIONS[normalized] || ALLOWED_TRANSITIONS[currentStatus] || [];

  const isStaff = userRole === 'diagnostic_staff';
  const isClinician = userRole === 'mo' || userRole === 'specialist' || userRole === 'admin';

  return (
    <div className="space-y-4" data-testid="investigation-pipeline">
      {/* 7-Step Visual Pipeline */}
      <div className="overflow-x-auto pb-2">
        <div className="flex items-center min-w-[700px] justify-between relative px-2">
          {/* Connector line behind steps */}
          <div className="absolute top-5 left-8 right-8 h-1 bg-slate-200 z-0" />
          <div
            className="absolute top-5 left-8 h-1 bg-teal-600 transition-all duration-300 z-0"
            style={{
              width: `${Math.max(0, (currentStageIndex / (PIPELINE_STAGES.length - 1)) * 100)}%`,
            }}
          />

          {PIPELINE_STAGES.map((stage, idx) => {
            const Icon = STAGE_ICONS[stage.id] || FileText;
            const isCompleted = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;
            const isPending = idx > currentStageIndex;

            let circleClasses = 'bg-slate-100 text-slate-400 border-slate-300';
            if (isCompleted) {
              circleClasses = 'bg-teal-600 text-white border-teal-600 ring-2 ring-teal-200';
            } else if (isCurrent) {
              circleClasses = 'bg-brand-orange text-white border-brand-orange ring-4 ring-orange-100 animate-pulse';
            }

            return (
              <div
                key={stage.id}
                className="flex flex-col items-center z-10 text-center space-y-1.5 w-24"
                data-testid={`pipeline-stage-${stage.id}`}
              >
                <div
                  className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${circleClasses}`}
                >
                  {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                </div>
                <div className="text-[11px] font-bold leading-tight">
                  <p className={isCurrent ? 'text-brand-orange' : isCompleted ? 'text-teal-900' : 'text-slate-400'}>
                    {stage.labelEn}
                  </p>
                  <p className="text-[10px] text-slate-500 font-telugu hidden sm:block">
                    {stage.labelTe}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Valid Next Actions Control Panel */}
      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Current Order Status:</span>
            <Badge
              variant={
                normalized === 'report_received' || normalized === 'clinician_reviewed'
                  ? 'success'
                  : normalized === 'advised'
                  ? 'warning'
                  : 'primary'
              }
            >
              {normalized.replace('_', ' ').toUpperCase()}
            </Badge>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            Role: <strong>{userRole.toUpperCase()}</strong>
          </span>
        </div>

        {/* Action Buttons: Only valid next steps enabled */}
        <div className="flex flex-wrap items-center gap-2 pt-1" data-testid="pipeline-actions">
          {/* 1. Schedule (if advised) */}
          <Button
            size="sm"
            variant="outline"
            disabled={disabled || !allowedNextStatuses.includes('scheduled')}
            onClick={() => onTransitionStatus && onTransitionStatus('scheduled')}
            className="min-h-[44px]"
            data-testid="btn-transition-scheduled"
            title={
              !allowedNextStatuses.includes('scheduled')
                ? 'Illegal jump: Order must be in Advised status to schedule.'
                : 'Schedule patient for diagnostic procedure'
            }
          >
            Mark Scheduled
          </Button>

          {/* 2. Sample Collected / Performed (if scheduled) */}
          <Button
            size="sm"
            variant="outline"
            disabled={
              disabled ||
              (!allowedNextStatuses.includes('sample_collected') &&
                !allowedNextStatuses.includes('performed'))
            }
            onClick={() => onTransitionStatus && onTransitionStatus('sample_collected')}
            className="min-h-[44px]"
            data-testid="btn-transition-sample-collected"
            title={
              !allowedNextStatuses.includes('sample_collected') &&
              !allowedNextStatuses.includes('performed')
                ? 'Illegal jump: Procedure must be scheduled first.'
                : 'Mark specimen / biopsy collected'
            }
          >
            Sample Collected
          </Button>

          {/* 3. Report Pending (if sample collected) */}
          <Button
            size="sm"
            variant="outline"
            disabled={disabled || !allowedNextStatuses.includes('report_pending')}
            onClick={() => onTransitionStatus && onTransitionStatus('report_pending')}
            className="min-h-[44px]"
            data-testid="btn-transition-report-pending"
            title={
              !allowedNextStatuses.includes('report_pending')
                ? 'Illegal jump: Specimen must be collected before processing report.'
                : 'Mark report pending pathology review'
            }
          >
            Report Pending
          </Button>

          {/* 4. Upload Report / Mark Report Received */}
          <Button
            size="sm"
            variant="primary"
            disabled={disabled || (!allowedNextStatuses.includes('report_received') && normalized !== 'sample_collected' && normalized !== 'report_pending')}
            onClick={() => onOpenUpload && onOpenUpload()}
            className="min-h-[44px]"
            data-testid="btn-upload-report"
            title={
              !allowedNextStatuses.includes('report_received') &&
              normalized !== 'sample_collected' &&
              normalized !== 'report_pending'
                ? 'Illegal jump: Cannot upload report before specimen collection.'
                : 'Upload diagnostic report (PDF/Image)'
            }
          >
            Upload Report File
          </Button>

          {/* 5. Clinician Review (MO/Specialist only; Report must be received) */}
          {isClinician && (
            <Button
              size="sm"
              variant="secondary"
              disabled={disabled || !allowedNextStatuses.includes('clinician_reviewed')}
              onClick={() => onOpenReview && onOpenReview()}
              className="min-h-[44px]"
              data-testid="btn-clinician-review"
              title={
                !allowedNextStatuses.includes('clinician_reviewed')
                  ? 'Illegal jump: Clinician review requires received diagnostic report.'
                  : 'Record clinician findings & decisions'
              }
            >
              Record Clinician Review
            </Button>
          )}

          {/* Clinician Action: Next Action (if reviewed) */}
          {isClinician && (
            <Button
              size="sm"
              variant="outline"
              disabled={disabled || !allowedNextStatuses.includes('next_action')}
              onClick={() => onTransitionStatus && onTransitionStatus('next_action')}
              className="min-h-[44px]"
              data-testid="btn-next-action"
              title={
                !allowedNextStatuses.includes('next_action')
                  ? 'Illegal jump: Must be clinician reviewed first.'
                  : 'Assign treatment or surgical next action'
              }
            >
              Transition to Next Action
            </Button>
          )}
        </div>

        {/* Guard message if user attempts an illegal transition or has disabled buttons */}
        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <AlertCircle className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          <span>
            Strict sequential pipeline enforced: Only permissible forward transitions are active.
          </span>
        </div>
      </div>
    </div>
  );
};

export default InvestigationPipeline;
