import React, { useState } from 'react';
import {
  Share2,
  Building2,
  Stethoscope,
  AlertTriangle,
  X,
  Send,
} from 'lucide-react';

import Button from '../common/Button.jsx';

export const CreateReferralModal = ({
  isOpen,
  onClose,
  onSubmitReferral,
  isSubmitting = false,
  patientName = 'Pangi Nani',
  patientCode = 'AD-GMAD-2026-0042',
}) => {
  const [toFacilityName, setToFacilityName] = useState('King George Hospital (KGH) Visakhapatnam');
  const [specialty, setSpecialty] = useState('Head & Neck Surgical Oncology');
  const [priority, setPriority] = useState('urgent');
  const [reasonText, setReasonText] = useState('Chronic non-scrapable leukoplakic plaque right buccal mucosa with suspected dysplasia. Urgent histopathological punch biopsy and surgical staging required.');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const facilities = [
    'King George Hospital (KGH) Visakhapatnam (Tertiary Cancer Center)',
    'District Hospital Paderu (Secondary Care Facility)',
    'Mahatma Gandhi Cancer Hospital & Research Institute, MVP Colony',
    'Community Health Center (CHC) Chintapalli',
  ];

  const specialties = [
    'Head & Neck Surgical Oncology',
    'Oral & Maxillofacial Pathology (Biopsy & Histology)',
    'Radiation Oncology',
    'Medical Oncology & Chemotherapy Coordination',
    'Oral Medicine & Radiology',
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reasonText || reasonText.trim().length < 5) {
      setError('Clinical reason for referral is mandatory and must be at least 5 characters.');
      return;
    }
    setError('');
    onSubmitReferral({
      toFacilityName,
      specialty,
      priority,
      reasonText: reasonText.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="referral-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-teal-50 text-brand-teal flex items-center justify-center shrink-0">
              <Share2 className="w-6 h-6" />
            </div>
            <div>
              <h2 id="referral-modal-title" className="text-xl font-extrabold text-slate-900">
                Create Oncology Specialist Referral
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                జిల్లా / టెర్షియరీ ఆసుపత్రికి క్యాన్సర్ రిఫరల్ ఆర్డర్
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

        {/* Patient Target Header */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 block">Patient Name:</span>
            <span className="font-bold text-slate-900">{patientName}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block">Patient ID:</span>
            <span className="font-mono font-bold text-brand-teal">{patientCode}</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Target Facility Selection */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Referred Hospital / Facility:
            </label>
            <select
              aria-label="Select referral facility"
              value={toFacilityName}
              onChange={(e) => setToFacilityName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[44px]"
            >
              {facilities.map((f, i) => (
                <option key={i} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          {/* Specialty Department Selection */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Specialist Department:
            </label>
            <select
              aria-label="Select specialist department"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[44px]"
            >
              {specialties.map((s, i) => (
                <option key={i} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Urgency / Priority Toggles */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Clinical Priority Level:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'routine', label: 'Routine (7-14 Days)' },
                { key: 'urgent', label: 'Urgent (24-48 Hours)' },
                { key: 'emergency', label: 'Emergency (Same Day)' },
              ].map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPriority(p.key)}
                  className={`p-2.5 rounded-xl border text-xs font-bold text-center transition-all min-h-[44px] ${
                    priority === p.key
                      ? p.key === 'urgent' || p.key === 'emergency'
                        ? 'bg-rose-50 border-rose-500 text-rose-700 ring-1 ring-rose-500'
                        : 'bg-brand-teal-50 border-brand-teal text-brand-teal ring-1 ring-brand-teal'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Clinical Reason for Referral (Mandatory) */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Clinical Reason for Referral (Required, min 5 chars):
            </label>
            <textarea
              rows={3}
              value={reasonText}
              onChange={(e) => {
                setReasonText(e.target.value);
                if (e.target.value.trim().length >= 5) setError('');
              }}
              placeholder="Detail suspected lesion morphology, duration, tobacco history, and investigation orders..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
            />
            {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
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
              variant="primary"
              size="md"
              isLoading={isSubmitting}
              leftIcon={<Send className="w-4 h-4" />}
              className="shadow-md min-h-[44px] px-6"
            >
              Authorize Referral / రిఫరల్ పంపండి
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateReferralModal;
