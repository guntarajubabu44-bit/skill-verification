import React, { useState } from 'react';
import {
  AlertTriangle,
  X,
  Send,
  HelpCircle,
  Truck,
  HeartCrack,
  Activity,
  Users,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import { useToast } from '../common/Toast.jsx';

export const MISSED_REASONS = [
  { key: 'transport_unavailable', label: 'Lack of transport / vehicle breakdown in agency tract', labelTe: 'రవాణా సౌకర్యం లేకపోవడం / వాహన సమస్య' },
  { key: 'acute_illness', label: 'Acute medical illness / high fever', labelTe: 'తీవ్రమైన అనారోగ్యం / జ్వరం' },
  { key: 'fear_anxiety', label: 'Fear of hospital / cancer diagnosis anxiety', labelTe: 'ఆసుపత్రి లేదా క్యాన్సర్ భయం' },
  { key: 'family_emergency', label: 'Family emergency / domestic obligations', labelTe: 'కుటుంబ అత్యవసర పరిస్థితి' },
  { key: 'agricultural_season', label: 'Agricultural harvesting season (Coffee / Millets)', labelTe: 'వ్యవసాయ పనుల ఒత్తిడి' },
  { key: 'other', label: 'Other documented clinical or personal reason', labelTe: 'ఇతర కారణాలు' },
];

export const MissedVisitModal = ({
  isOpen,
  onClose,
  onSubmitMissed,
  referral = {
    referralCode: 'REF-2026-8812',
    patient: {
      name: 'Pangi Nani',
      patientCode: 'AD-GMAD-2026-0042',
    },
  },
}) => {
  const { addToast } = useToast();
  const [selectedReason, setSelectedReason] = useState('transport_unavailable');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedReason) {
      setError('Please select a primary reason for the missed hospital visit.');
      return;
    }

    setIsSubmitting(true);
    try {
      const selectedObj = MISSED_REASONS.find((r) => r.key === selectedReason);
      const reasonSummary = `${selectedObj?.label || selectedReason}${notes.trim() ? `: ${notes.trim()}` : ''}`;
      
      if (onSubmitMissed) {
        await onSubmitMissed({
          reasonKey: selectedReason,
          reasonText: reasonSummary,
        });
      }
      addToast('Missed visit recorded. Patient navigator alerted for follow-up.', 'warning');
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record missed visit.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="missed-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h2 id="missed-modal-title" className="text-xl font-extrabold text-slate-900">
                Record Missed Hospital Visit
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                హాజరుకాని రోగి రెఫరల్ సందర్శన నమోదు
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Patient Snapshot */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
          <span className="text-slate-400 font-semibold block">Patient Record:</span>
          <span className="font-bold text-slate-900 text-sm">{referral.patient?.name}</span>
          <span className="text-slate-500 font-mono text-[11px] block">
            {referral.patient?.patientCode} • Ref: {referral.referralCode}
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Reason Picker */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Document Primary Reason for Non-Attendance:
            </label>
            <div className="space-y-1.5">
              {MISSED_REASONS.map((r) => {
                const isSelected = selectedReason === r.key;
                return (
                  <button
                    type="button"
                    key={r.key}
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedReason(r.key)}
                    className={`w-full p-2.5 rounded-xl border text-left transition-all min-h-[44px] flex items-start justify-between ${
                      isSelected
                        ? 'border-amber-500 bg-amber-50/80 text-amber-950 font-bold ring-1 ring-amber-500'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <div>
                      <span className="block text-xs">{r.label}</span>
                      <span className="block text-[10px] font-telugu text-slate-500 mt-0.5">{r.labelTe}</span>
                    </div>
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-600 mt-1 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notes textarea */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Hospital Staff Follow-up Notes (Optional):
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Spoke with ASHA worker Lakshmi; patient had no vehicle to cross river stream..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              className="min-h-[44px]"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              leftIcon={<Send className="w-4 h-4" />}
              className="min-h-[44px] px-6 shadow-md bg-amber-600 hover:bg-amber-700"
            >
              Confirm Missed Visit
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MissedVisitModal;
