import React, { useState } from 'react';
import { AlertTriangle, UserCheck, UserPlus, X, ShieldAlert } from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';

export const DuplicateWarningModal = ({
  isOpen,
  candidates = [],
  onSelectExisting,
  onCreateAnyway,
  onCancel,
}) => {
  const [overrideReason, setOverrideReason] = useState('');
  const [showOverrideInput, setShowOverrideInput] = useState(false);

  if (!isOpen) return null;

  const handleConfirmOverride = () => {
    if (!overrideReason.trim()) return;
    onCreateAnyway(overrideReason);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 id="duplicate-dialog-title" className="text-xl font-bold text-slate-900">
                Potential Duplicate Patient Detected
              </h2>
              <p className="text-xs text-slate-500 font-telugu mt-0.5">
                సారూప్య రోగి రికార్డులు గుర్తించబడ్డాయి
              </p>
            </div>
          </div>

          <button
            onClick={onCancel}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Explainer */}
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            The platform identified matching patient records in the database with identical demographic or contact parameters. Creating duplicates fragments longitudinal medical tracking.
          </div>
        </div>

        {/* Candidate Matches List */}
        <div className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block">
            Existing Matched Records ({candidates.length}):
          </span>

          <div className="space-y-2.5">
            {candidates.map((cand, idx) => {
              const p = cand.patient || {};
              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-brand-teal-50/50 hover:border-brand-teal-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">
                        {p.name || 'Unknown Patient'}
                      </span>
                      <span className="font-mono text-xs text-brand-teal font-semibold">
                        ({p.patientCode || 'ID Pending'})
                      </span>
                      <Badge variant="warning" size="sm">
                        {cand.matchReason || 'DEMOGRAPHIC_MATCH'}
                      </Badge>
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Age: ~{p.approxAgeYears ?? 'N/A'} yrs</span>
                      <span>Village: {p.address?.village || 'Agency Area'}</span>
                      <span>Mandal: {p.address?.mandal || 'G. Madugula'}</span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSelectExisting(p)}
                    leftIcon={<UserCheck className="w-4 h-4 text-brand-teal" />}
                    className="shrink-0 min-h-[44px]"
                  >
                    Use Existing
                  </Button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Override Form */}
        {showOverrideInput ? (
          <div className="space-y-3 pt-3 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700">
              Clinical Override Justification Reason *
            </label>
            <textarea
              required
              rows={2}
              placeholder="e.g. Verified voter ID; different individual with similar name in same hamlet."
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowOverrideInput(false)}
              >
                Cancel Override
              </Button>
              <Button
                type="button"
                variant="accent"
                size="sm"
                disabled={!overrideReason.trim()}
                onClick={handleConfirmOverride}
                leftIcon={<UserPlus className="w-4 h-4" />}
              >
                Confirm & Create Record
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onCancel}
              className="flex-1"
            >
              Go Back & Edit
            </Button>
            <Button
              type="button"
              variant="accent"
              size="md"
              onClick={() => setShowOverrideInput(true)}
              leftIcon={<UserPlus className="w-4 h-4" />}
              className="flex-1"
            >
              Create Anyway with Reason
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default DuplicateWarningModal;
