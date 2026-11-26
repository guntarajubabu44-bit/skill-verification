import React, { useState } from 'react';
import { X, Phone, MessageSquare, Home, Radio, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { CONTACT_CHANNELS, CONTACT_OUTCOMES, navigatorApi } from '../../api/navigatorApi.js';
import { useToast } from '../common/Toast.jsx';

export const ContactAttemptModal = ({
  isOpen,
  onClose,
  patient,
  onAttemptLogged,
}) => {
  const { addToast } = useToast();

  const [channel, setChannel] = useState('phone');
  const [outcome, setOutcome] = useState('reached_confirmed');
  const [notes, setNotes] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState(
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !patient) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!outcome) {
      setError('Please select an outcome chip.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const record = await navigatorApi.recordContactAttempt({
        patientId: patient.patientId || patient._id,
        channel,
        outcome,
        notes,
        nextFollowUpDate,
      });

      addToast('Patient contact attempt logged.', 'success');
      if (onAttemptLogged) {
        onAttemptLogged({
          ...record,
          outcome,
          channel,
          timestamp: new Date().toISOString(),
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record contact attempt.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 id="contact-modal-title" className="text-lg font-bold text-slate-900">
              Log Patient Contact Attempt
            </h2>
            <p className="text-xs text-slate-500 font-telugu">
              రోగి సంప్రదింపు రికార్డు నమోదు చేయండి
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Patient banner */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs flex justify-between items-center">
          <div>
            <span className="font-bold text-slate-800 text-sm block">{patient.name}</span>
            <span className="text-slate-500 font-mono text-[11px]">
              {patient.patientCode} • {patient.village}, {patient.mandal}
            </span>
          </div>
          <Badge variant="primary" size="sm">
            {patient.stage}
          </Badge>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Channel Picker */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 block">Communication Channel:</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CONTACT_CHANNELS.map((ch) => (
                <button
                  type="button"
                  key={ch.id}
                  onClick={() => setChannel(ch.id)}
                  data-testid={`channel-chip-${ch.id}`}
                  className={`p-2.5 rounded-xl border text-left transition-all min-h-[44px] ${
                    channel === ch.id
                      ? 'border-brand-teal bg-teal-50 text-teal-900 font-bold ring-2 ring-teal-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="block text-xs">{ch.labelEn}</span>
                  <span className="block text-[10px] text-slate-400 font-telugu">{ch.labelTe}</span>
                </button>
              ))}
            </div>
          </div>

          {/* One-Tap Outcome Chips */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 block">
              Outcome (Select One-Tap Chip) <span className="text-rose-500">*</span>:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" data-testid="outcome-chips-container">
              {CONTACT_OUTCOMES.map((out) => {
                const isSelected = outcome === out.id;
                return (
                  <button
                    type="button"
                    key={out.id}
                    onClick={() => setOutcome(out.id)}
                    data-testid={`outcome-chip-${out.id}`}
                    className={`p-3 rounded-xl border text-left transition-all min-h-[44px] flex items-center justify-between ${
                      isSelected
                        ? 'border-brand-teal bg-teal-50 text-teal-950 font-bold ring-2 ring-teal-500/20 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div>
                      <span className="block text-xs">{out.labelEn}</span>
                      <span className="block text-[10px] text-slate-400 font-telugu">{out.labelTe}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-brand-teal flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Follow Up Date */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Next Scheduled Contact / Visit Date:</label>
            <input
              type="date"
              data-testid="next-followup-date-input"
              value={nextFollowUpDate}
              onChange={(e) => setNextFollowUpDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Encounter Notes / Action Agreed:</label>
            <textarea
              rows={2}
              data-testid="contact-notes-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Patient agreed to take the 7 AM bus; son will accompany. Feeder vehicle alerted..."
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
            />
          </div>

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
              variant="primary"
              disabled={loading}
              className="min-h-[44px]"
              data-testid="submit-contact-attempt-btn"
            >
              {loading ? 'Saving...' : 'Save Contact Record'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ContactAttemptModal;
