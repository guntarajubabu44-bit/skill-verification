import React, { useState } from 'react';
import { X, ShieldAlert, AlertTriangle, Lock, CheckCircle2 } from 'lucide-react';
import Button from '../common/Button.jsx';
import { timelineApi } from '../../api/timelineApi.js';
import { useToast } from '../common/Toast.jsx';

export const BREAK_GLASS_REASONS = [
  'Acute Emergency Trauma / Unresponsive Patient',
  'Suspected Acute Malignant Complication / Airway Compromise',
  'Out-of-Mandal Critical Referral Without Digital Transfer Slip',
  'Direct Intensive Care Unit (ICU) Inpatient Admission',
  'Other Documented Medical Emergency',
];

export const BreakGlassModal = ({
  isOpen,
  onClose,
  patientId,
  actorRole = 'specialist',
  onBreakGlassSuccess,
}) => {
  const { addToast } = useToast();

  const [selectedPresetReason, setSelectedPresetReason] = useState(BREAK_GLASS_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalReason = customReason.trim()
      ? `${selectedPresetReason}: ${customReason.trim()}`
      : selectedPresetReason;

    if (!finalReason || finalReason.length < 10) {
      setError('Please provide a specific clinical reason (at least 10 characters).');
      return;
    }

    if (!acknowledged) {
      setError('You must acknowledge that this emergency break-glass action is logged.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const result = await timelineApi.recordBreakGlassAccess({
        patientId,
        reason: finalReason,
        actorRole,
      });

      addToast('Emergency Break-Glass access logged and granted.', 'warning');
      if (onBreakGlassSuccess) {
        onBreakGlassSuccess({
          reason: finalReason,
          breakGlassId: result.breakGlassId || 'BG-2026-9021',
          timestamp: new Date().toISOString(),
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to authorize break-glass access.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="break-glass-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border-2 border-rose-400 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Header with High-Contrast Red Warning */}
        <div className="flex items-start justify-between border-b border-rose-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-100 text-rose-700 rounded-xl">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 id="break-glass-title" className="text-lg font-black text-rose-950">
                Emergency "Break-Glass" Access
              </h2>
              <p className="text-xs text-rose-700 font-telugu">
                అత్యవసర ప్రాప్యత (ఆడిట్ నమోదుతో కూడిన రికార్డు)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Banner */}
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-rose-950">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>High-Priority Security Notification:</span>
          </div>
          <p className="leading-relaxed">
            Emergency Break-Glass bypasses normal referral boundaries for urgent clinical care.
            This action generates a permanent immutable audit trail that is immediately reviewed by the
            District Health Administration and Information Security Officer.
          </p>
        </div>

        {error && (
          <div
            data-testid="break-glass-error-msg"
            className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-xs text-rose-900 font-semibold"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Reason Selection */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 block">
              Emergency Clinical Justification <span className="text-rose-600">*</span>:
            </label>
            <select
              data-testid="break-glass-reason-select"
              value={selectedPresetReason}
              onChange={(e) => setSelectedPresetReason(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-rose-500 min-h-[44px]"
            >
              {BREAK_GLASS_REASONS.map((r, i) => (
                <option key={i} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Additional details */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Additional Circumstantial Notes (Optional / Specific Condition):
            </label>
            <textarea
              rows={2}
              data-testid="break-glass-notes-textarea"
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="e.g. Patient presented to casualty with acute oral bleeding, referral unavailable..."
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Acknowledgement Checkbox */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              data-testid="break-glass-ack-checkbox"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              className="mt-0.5 text-rose-600 focus:ring-rose-500 h-4 w-4 rounded"
            />
            <span className="text-slate-700 text-xs font-medium">
              I certify under clinical oath that this emergency access is solely for urgent patient care,
              and I acknowledge that this access is permanently recorded and subject to audit review.
            </span>
          </label>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="secondary"
              disabled={loading}
              className="min-h-[44px] bg-rose-600 hover:bg-rose-700 text-white border-transparent"
              data-testid="confirm-break-glass-btn"
            >
              {loading ? 'Authorizing...' : 'Authorize Emergency Break-Glass'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BreakGlassModal;
