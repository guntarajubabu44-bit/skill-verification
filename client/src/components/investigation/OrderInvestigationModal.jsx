import React, { useState } from 'react';
import { X, AlertCircle, FileCheck, ShieldAlert, Sparkles } from 'lucide-react';
import Button from '../common/Button.jsx';
import { INVESTIGATION_TYPES, investigationApi } from '../../api/investigationApi.js';
import { MOCK_FACILITIES } from '../../api/referralApi.js';
import { useToast } from '../common/Toast.jsx';

export const OrderInvestigationModal = ({
  isOpen,
  onClose,
  onOrderCreated,
  prefilledPatient = null,
}) => {
  const { addToast } = useToast();

  const [type, setType] = useState('biopsy');
  const [priority, setPriority] = useState('urgent');
  const [facilityId, setFacilityId] = useState('fac-001');
  const [anatomicalSite, setAnatomicalSite] = useState('');
  const [clinicalIndication, setClinicalIndication] = useState('');
  const [patientId, setPatientId] = useState(prefilledPatient?._id || 'pat-001');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!type) {
      setError('Please select an investigation type.');
      return;
    }
    if (!clinicalIndication.trim() || clinicalIndication.trim().length < 5) {
      setError('Clinical indication must be at least 5 characters long.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const order = await investigationApi.orderInvestigation({
        patientId,
        facilityId,
        type,
        clinicalIndication,
        anatomicalSite: anatomicalSite || 'Oral Cavity',
        priority,
      });

      addToast('Diagnostic investigation successfully ordered.', 'success');
      if (onOrderCreated) {
        onOrderCreated(order);
      }
      onClose();
    } catch (err) {
      setError(err.messageEn || err.message || 'Failed to place investigation order.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-investigation-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 id="order-investigation-title" className="text-xl font-bold text-slate-900">
              Order Diagnostic Investigation
            </h2>
            <p className="text-xs text-slate-500 font-telugu">
              వైద్య నిర్ధారణ పరిశోధనను ఆదేశించండి
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Persistent Warning Banner required by regulatory guidelines */}
        <div
          data-testid="persistent-investigation-disclaimer"
          className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 flex items-start gap-2.5 shadow-sm"
        >
          <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold text-amber-950">
              A photograph or AI flag does not replace biopsy or pathology when clinically indicated.
            </p>
            <p className="font-telugu text-[11px] text-amber-800">
              వైద్యపరంగా అవసరమైనప్పుడు ఒక ఫోటో లేదా AI సూచిక బయాప్సీ లేదా పాథాలజీకి ప్రత్యామ్నాయం కాదు.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Patient Info Display */}
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 block">Patient:</span>
              <span className="font-bold text-slate-800 text-sm">
                {prefilledPatient?.name || 'Pangi Nani (23 Yrs • Male)'}
              </span>
              <span className="text-slate-500 text-[11px] block">
                ID: {prefilledPatient?.patientCode || 'AD-GMAD-2026-0042'} • Village: {prefilledPatient?.village || 'Nurmati'}
              </span>
            </div>
          </div>

          {/* Investigation Type Selector */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 block">
              Investigation Modality / Type <span className="text-rose-500">*</span>:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INVESTIGATION_TYPES.map((t) => (
                <label
                  key={t.id}
                  className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-all ${
                    type === t.id
                      ? 'border-brand-teal bg-teal-50/60 ring-2 ring-teal-500/20 shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="investigationType"
                    value={t.id}
                    checked={type === t.id}
                    onChange={(e) => setType(e.target.value)}
                    className="mt-0.5 text-teal-600 focus:ring-teal-500"
                  />
                  <div>
                    <span className="font-bold text-slate-900 block text-xs">{t.labelEn}</span>
                    <span className="text-[10px] text-slate-500 font-telugu block">{t.labelTe}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Priority & Target Facility */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Priority Level:</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
              >
                <option value="urgent">Urgent (SLA &lt; 7 Days)</option>
                <option value="routine">Routine (SLA &lt; 14 Days)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-slate-700 block">Designated Facility:</label>
              <select
                value={facilityId}
                onChange={(e) => setFacilityId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
              >
                {MOCK_FACILITIES.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.name} ({f.distanceKm} km)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Anatomical Site */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Anatomical Site / Biopsy Location:
            </label>
            <input
              type="text"
              value={anatomicalSite}
              onChange={(e) => setAnatomicalSite(e.target.value)}
              placeholder="e.g. Right buccal mucosa, Left lateral tongue, Floor of mouth"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>

          {/* Clinical Indication */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Clinical Indication & Notes <span className="text-rose-500">*</span>:
            </label>
            <textarea
              rows={3}
              value={clinicalIndication}
              onChange={(e) => setClinicalIndication(e.target.value)}
              placeholder="Describe clinical findings, lesion morphology, induration, duration, and objective..."
              className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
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
              data-testid="submit-order-btn"
            >
              {loading ? 'Ordering...' : 'Confirm & Place Order'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderInvestigationModal;
