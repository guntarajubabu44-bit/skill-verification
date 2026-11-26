import React, { useState } from 'react';
import {
  RotateCcw,
  AlertTriangle,
  X,
  Camera,
  Check,
} from 'lucide-react';

import Button from '../common/Button.jsx';

export const RecaptureModal = ({
  isOpen,
  onClose,
  onSubmitRecapture,
  isSubmitting = false,
}) => {
  const [selectedSites, setSelectedSites] = useState(['cheek']);
  const [reason, setReason] = useState('Severe motion blur and saliva flash glare on buccal mucosa prevents clear visualization of plaque margins.');
  const [instructions, setInstructions] = useState('Please wipe saliva with dry sterile gauze and use wooden spatula to hold cheek steady under torchlight.');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const sites = [
    { key: 'tongue', label: 'Tongue (నాలుక)' },
    { key: 'cheek', label: 'Buccal Mucosa / Cheeks (బుగ్గ లోపలి పొర)' },
    { key: 'palate', label: 'Palate (అంగిలి)' },
    { key: 'gums', label: 'Gums & Ridge (చిగుళ్ళు)' },
    { key: 'floor_of_mouth', label: 'Floor of Mouth (నాలుక క్రింది భాగం)' },
  ];

  const toggleSite = (siteKey) => {
    setSelectedSites((prev) =>
      prev.includes(siteKey)
        ? prev.filter((k) => k !== siteKey)
        : [...prev, siteKey]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (reason.trim().length < 5) {
      setError('Clinical reason for recapture must be at least 5 characters.');
      return;
    }
    setError('');
    onSubmitRecapture({
      siteTags: selectedSites,
      reason: reason.trim(),
      instructionsForVhw: instructions.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="recapture-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Camera className="w-6 h-6" />
            </div>
            <div>
              <h2 id="recapture-modal-title" className="text-xl font-extrabold text-slate-900">
                Request Image Recapture
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                ఆరోగ్య కార్యకర్తకు మళ్ళీ ఫోటో తీయవలసిన ఆదేశం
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Sites Multi-select */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Select Anatomical Sites to Recapture:
            </label>
            <div className="space-y-1.5">
              {sites.map((s) => {
                const checked = selectedSites.includes(s.key);
                return (
                  <button
                    type="button"
                    key={s.key}
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleSite(s.key)}
                    className={`w-full p-2.5 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all min-h-[44px] ${
                      checked
                        ? 'border-brand-teal bg-brand-teal-50/50 font-bold text-brand-teal ring-1 ring-brand-teal'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span>{s.label}</span>
                    {checked && <Check className="w-4 h-4 text-brand-teal" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reason Input */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Clinical Reason for Recapture (Required, min 5 chars):
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (e.target.value.trim().length >= 5) setError('');
              }}
              placeholder="e.g. Excessive blur or darkness on lateral border of tongue..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
            />
            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
          </div>

          {/* Instructions for Frontline VHW */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Specific Instructions for Frontline ASHA/VHW:
            </label>
            <textarea
              rows={2}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g. Direct torchlight and hold gauze to dry mucosa..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
            />
          </div>

          {/* Actions */}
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
              variant="accent"
              size="md"
              isLoading={isSubmitting}
              leftIcon={<RotateCcw className="w-4 h-4" />}
              className="shadow-md min-h-[44px]"
            >
              Submit Recapture Request
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecaptureModal;
