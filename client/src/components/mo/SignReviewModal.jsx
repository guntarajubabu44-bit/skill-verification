import React from 'react';
import {
  FileCheck2,
  Shield,
  Clock,
  AlertTriangle,
  X,
  UserCheck,
} from 'lucide-react';

import Button from '../common/Button.jsx';

export const SignReviewModal = ({
  isOpen,
  onClose,
  onConfirmSign,
  reviewerName = 'Dr. V. S. Ramana, MBBS, MD',
  registrationNumber = 'APMC/2018/48921',
  facility = 'PHC G. Madugula',
  decisionSummary = 'SUSPECTED_OPMD_BIOPSY_RECOMMENDED',
  isSigning = false,
}) => {
  if (!isOpen) return null;

  const currentTimestamp = new Date().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <FileCheck2 className="w-6 h-6" />
            </div>
            <div>
              <h2 id="sign-modal-title" className="text-xl font-extrabold text-slate-900">
                Confirm Legal Clinical Signature
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                వైద్య నిర్ధారణ సంతకం ధృవీకరణ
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

        {/* Clinician Identity Metadata */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
          <div className="flex justify-between border-b border-slate-200/80 pb-2">
            <span className="text-slate-500 font-semibold">Authorizing Clinician:</span>
            <span className="font-bold text-slate-900">{reviewerName}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200/80 pb-2">
            <span className="text-slate-500 font-semibold">Medical Registration:</span>
            <span className="font-mono font-bold text-blue-700">{registrationNumber}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200/80 pb-2">
            <span className="text-slate-500 font-semibold">Assigned Health Center:</span>
            <span className="font-medium text-slate-900">{facility}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200/80 pb-2">
            <span className="text-slate-500 font-semibold">Signature Timestamp:</span>
            <span className="font-mono text-slate-700">{currentTimestamp}</span>
          </div>
          <div className="flex justify-between pt-1">
            <span className="text-slate-500 font-semibold">Clinical Action:</span>
            <span className="font-bold uppercase text-brand-orange-600">{decisionSummary}</span>
          </div>
        </div>

        {/* Lock Warning Notice */}
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
          <div className="flex items-center gap-2 font-bold text-amber-800">
            <Shield className="w-4 h-4 text-amber-600 shrink-0" />
            <span>DPDP Act & Clinical Audit Lock Notice:</span>
          </div>
          <p className="leading-relaxed">
            Once signed, this clinical note is locked and rendered read-only for tamper-evident medical audit. Any subsequent revisions must be submitted as a formal Version 2 amendment note.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={onClose}
            className="min-h-[44px]"
          >
            Cancel / రద్దు
          </Button>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={onConfirmSign}
            isLoading={isSigning}
            leftIcon={<UserCheck className="w-4 h-4" />}
            className="shadow-lg min-h-[44px] px-6 bg-blue-600 hover:bg-blue-700"
          >
            Sign & Lock Note / సంతకం చేయండి
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SignReviewModal;
