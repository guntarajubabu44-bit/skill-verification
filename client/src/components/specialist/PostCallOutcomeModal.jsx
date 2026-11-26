import React, { useState } from 'react';
import {
  FileCheck2,
  Stethoscope,
  AlertTriangle,
  X,
  Send,
  Calendar,
  ClipboardList,
  Check,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import { useToast } from '../common/Toast.jsx';

export const PostCallOutcomeModal = ({
  isOpen,
  onClose,
  onSubmitOutcome,
  appointmentId = 'apt-tele-001',
  patientName = 'Pangi Nani',
  patientCode = 'AD-GMAD-2026-0042',
  specialistName = 'Dr. A. K. Rao, MS, MCh (Surgical Oncology)',
}) => {
  const { addToast } = useToast();

  const [clinicalNotes, setClinicalNotes] = useState(
    'Reviewed intraoral images and real-time visual examination via teleconsult. Homogeneous leukoplakic plaque on right buccal mucosa confirmed with mild margins induration. No palpable cervical lymphadenopathy. High clinical suspicion of Oral Potentially Malignant Disorder (OPMD) with mild-to-moderate dysplasia.'
  );

  const [outcome, setOutcome] = useState('biopsy_mandatory');
  const [nextAction, setNextAction] = useState(
    'Patient expedited for urgent outpatient diagnostic punch biopsy at KGH Department of Surgical Oncology next Tuesday. Patient instructed on immediate tobacco/gutkha cessation.'
  );

  // Investigations advised checklist
  const availableInvestigations = [
    { key: 'punch_biopsy', label: 'Incisional / Punch Biopsy (Histopathology)' },
    { key: 'fnac_lymph_node', label: 'Fine Needle Aspiration Cytology (FNAC) of Lymph Node' },
    { key: 'cect_neck', label: 'Contrast-Enhanced CT (CECT) of Neck & Oral Cavity' },
    { key: 'chest_xray', label: 'Chest X-Ray (PA View)' },
    { key: 'routine_blood_panel', label: 'Complete Hemogram, Coagulation Profile & Viral Markers' },
  ];

  const [selectedInvestigations, setSelectedInvestigations] = useState(['punch_biopsy', 'cect_neck']);

  // Follow-up recommendation
  const [followupDays, setFollowupDays] = useState(7);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const toggleInvestigation = (key) => {
    setSelectedInvestigations((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!clinicalNotes || clinicalNotes.trim().length < 5) {
      setFormError('Clinical consultation notes are required (min 5 characters).');
      return;
    }

    if (!nextAction || nextAction.trim().length < 5) {
      setFormError('Next action summary is required (min 5 characters).');
      return;
    }

    setIsSubmitting(true);
    try {
      const outcomePayload = {
        appointmentId,
        clinicalNotes: clinicalNotes.trim(),
        outcome,
        nextAction: nextAction.trim(),
        investigationsAdvised: selectedInvestigations,
        followupRecommendation: {
          required: true,
          withinDays: Number(followupDays),
          notes: `Follow-up evaluation within ${followupDays} days after biopsy review.`,
        },
        specialistName,
      };

      if (onSubmitOutcome) {
        await onSubmitOutcome(outcomePayload);
      }
      addToast('Specialist consultation outcome saved and signed.', 'success');
      onClose();
    } catch (err) {
      setFormError(err.message || 'Failed to record consultation outcome.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h2 id="outcome-modal-title" className="text-xl font-extrabold text-slate-900">
                Post-Consultation Clinical Outcome & Prescription
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                టెలి-ఆంకాలజీ ముగింపు నివేదిక మరియు వైద్య సిఫార్సులు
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

        {/* Patient / Specialist Meta */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-slate-400 font-semibold block">Patient Record:</span>
            <span className="font-bold text-slate-900">{patientName}</span>
            <span className="text-slate-500 font-mono text-[11px] block">{patientCode}</span>
          </div>
          <div className="text-right">
            <span className="text-slate-400 font-semibold block">Consulting Oncologist:</span>
            <span className="font-bold text-blue-900">{specialistName}</span>
          </div>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Clinical Findings & Notes */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Specialist Clinical Observations & Discussion:
            </label>
            <textarea
              rows={3}
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
              placeholder="Record lesion characteristics, discussion with patient/MO, and diagnostic rationale..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          {/* Authoritative Outcome Selector */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Authoritative Clinical Outcome / తీర్పు:
            </label>
            <select
              aria-label="Authoritative Clinical Outcome"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[44px]"
            >
              <option value="biopsy_mandatory">Biopsy Mandatory (Urgent Histopathology)</option>
              <option value="imaging_advised">Radiological Imaging Advised (CECT / MRI)</option>
              <option value="conservative_monitoring">Conservative Monitoring & Medical Therapy</option>
              <option value="refer_to_surgical_oncology">Direct Surgical Oncology Admission</option>
              <option value="lifestyle_counseling_only">Tobacco Cessation Counseling Only</option>
            </select>
          </div>

          {/* Investigations Recommended Checklist */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Recommended Diagnostic Investigations:
            </label>
            <div className="space-y-1.5">
              {availableInvestigations.map((inv) => {
                const checked = selectedInvestigations.includes(inv.key);
                return (
                  <button
                    type="button"
                    key={inv.key}
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => toggleInvestigation(inv.key)}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all min-h-[40px] ${
                      checked
                        ? 'border-blue-500 bg-blue-50/70 text-blue-900 font-bold ring-1 ring-blue-500'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                    }`}
                  >
                    <span>{inv.label}</span>
                    {checked && <Check className="w-4 h-4 text-blue-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Action & Followup Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">
                Next Action / Referral Instruction:
              </label>
              <textarea
                rows={2}
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="Explicit next steps for patient, VHW, and PHC MO..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">
                Follow-up Within:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="90"
                  aria-label="Follow-up days"
                  value={followupDays}
                  onChange={(e) => setFollowupDays(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[44px]"
                />
                <span className="text-slate-500 font-semibold">Days</span>
              </div>
            </div>
          </div>

          {/* Submit Actions */}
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
              className="min-h-[44px] px-6 shadow-md bg-blue-600 hover:bg-blue-700"
            >
              Sign & Finalize Outcome Note
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PostCallOutcomeModal;
