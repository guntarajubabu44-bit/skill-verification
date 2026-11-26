import React from 'react';
import {
  UserCheck,
  Stethoscope,
  Calendar,
  FileCheck2,
  FileText,
  MapPin,
  Clock,
  CheckCircle2,
  Shield,
  AlertCircle,
} from 'lucide-react';

import Card from '../common/Card.jsx';
import Badge from '../common/Badge.jsx';

export const ClinicianDecisionPanel = ({
  decision,
  className = '',
}) => {
  const clinician = decision || {
    doctorName: 'Dr. V. S. Ramana, MBBS, MD',
    designation: 'Medical Officer (In-Charge)',
    registrationNumber: 'APMC/2018/48921',
    facility: 'PHC G. Madugula, ITDA Paderu Division',
    signedAt: '2026-03-18T11:45:00.000Z',
    clinicalConclusion: 'Homogeneous non-scrapable leukoplakic lesion on right buccal mucosa measuring ~2.5cm x 1.2cm. Correlates with 20-year chronic khaini chewing.',
    clinicalDecision: 'SUSPECTED_OPMD_BIOPSY_RECOMMENDED',
    overrideOfAI: false,
    recommendedAction: 'Order 4mm Punch Biopsy and urgent specialist consultation at King George Hospital (KGH) Visakhapatnam.',
    patientInstructions: 'Immediate cessation of tobacco & areca nut. Vitamin A/antioxidant therapeutic support prescribed. Biopsy scheduled for 24-Mar-2026.',
  };

  const formattedSignTime = new Date(clinician.signedAt).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card
      data-testid="clinician-decision-panel"
      className={`p-6 bg-blue-50/70 border-2 border-blue-400/80 rounded-3xl shadow-lg space-y-6 ${className}`}
    >
      {/* Clinician Decision Header (Visually Distinct from AI Panel) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-xs">
              <UserCheck className="w-3.5 h-3.5" />
              Clinician decision
            </span>
            <span className="text-blue-400">•</span>
            <span className="text-xs text-blue-800 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
              Clinically Signed & Verified
            </span>
          </div>

          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-blue-600 shrink-0" />
            <span>{clinician.doctorName}</span>
          </h2>
          <p className="text-xs text-slate-600">
            {clinician.designation} • Reg No: <strong>{clinician.registrationNumber}</strong>
          </p>
        </div>

        <div className="text-right space-y-0.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 justify-end">
            <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Signed: <strong>{formattedSignTime}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 justify-end text-[11px] text-slate-500">
            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
            <span>{clinician.facility}</span>
          </div>
        </div>
      </div>

      {/* Clinical Findings & Diagnoses */}
      <div className="space-y-3">
        <div className="p-4 rounded-2xl bg-white border border-blue-200 space-y-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
            Clinician Physical Examination & Impression:
          </span>
          <p className="text-xs text-slate-900 font-medium leading-relaxed">
            {clinician.clinicalConclusion}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-white border border-blue-200 space-y-1">
            <span className="text-slate-500 font-semibold block">Official Clinical Action:</span>
            <span className="font-bold text-blue-900 block">{clinician.recommendedAction}</span>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-blue-200 space-y-1">
            <span className="text-slate-500 font-semibold block">Patient Guidance & Treatment:</span>
            <span className="font-medium text-slate-800 block">{clinician.patientInstructions}</span>
          </div>
        </div>
      </div>

      {/* Human Clinician Authority Guarantee Tag */}
      <div className="p-3 rounded-xl bg-blue-100/70 border border-blue-300/80 text-[11px] text-blue-900 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-blue-700 shrink-0" />
          <span>
            Physical doctor review is the sole legal authority for referral authorization, biopsy prescription, and oncology care.
          </span>
        </div>
        <span className="font-mono font-bold text-blue-800 uppercase text-[10px] hidden sm:inline">
          DPDP Audited
        </span>
      </div>
    </Card>
  );
};

export default ClinicianDecisionPanel;
