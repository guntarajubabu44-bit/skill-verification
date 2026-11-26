import React, { useRef } from 'react';
import {
  Printer,
  X,
  Building2,
  User,
  Shield,
  QrCode,
  Calendar,
  Clock,
  Phone,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';

export const ReferralSlipModal = ({
  isOpen,
  onClose,
  referral = {
    referralCode: 'REF-2026-8812',
    patient: {
      patientCode: 'AD-GMAD-2026-0042',
      name: 'Pangi Nani',
      approxAgeYears: 23,
      sex: 'male',
      village: 'Nurmati',
      mandal: 'G. Madugula',
      contactNumber: '94401XXXXX',
    },
    designatedHospital: {
      name: 'King George Hospital (KGH) Visakhapatnam',
      mandal: 'Visakhapatnam Urban',
    },
    assignedSpecialist: {
      fullName: 'Dr. A. K. Rao, MS, MCh (Surgical Oncology)',
      specialty: 'Head & Neck Surgical Oncology',
    },
    fromFacility: 'PHC G. Madugula',
    priority: 'urgent',
    specialty: 'Head & Neck Surgical Oncology',
    reasonText: 'Urgent evaluation for non-scrapable leukoplakic plaque with trismus.',
    createdAt: new Date().toISOString(),
  },
}) => {
  const slipRef = useRef(null);
  if (!isOpen || !referral) return null;

  const handlePrint = () => {
    window.print();
  };

  const formattedDate = new Date(referral.createdAt || Date.now()).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="referral-slip-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[94vh] overflow-y-auto">
        {/* Modal Top Actions (Hidden on physical print) */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
              Official Medical Document
            </span>
            <span className="text-xs text-slate-500 font-telugu">
              అధికారిక ఆసుపత్రి రెఫరల్ స్లిప్
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handlePrint}
              leftIcon={<Printer className="w-4 h-4" />}
              className="min-h-[40px]"
            >
              Print Slip / ముద్రించండి
            </Button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PRINTABLE SLIP CONTENT */}
        <div
          ref={slipRef}
          data-testid="printable-referral-slip"
          className="p-6 sm:p-8 rounded-2xl border-2 border-slate-900 bg-white space-y-6 print:border-none print:p-0 text-slate-900"
        >
          {/* Slip Header */}
          <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold text-slate-600 uppercase tracking-widest font-mono">
                Government of Andhra Pradesh • Health, Medical & Family Welfare Dept
              </div>
              <h1 id="referral-slip-title" className="text-2xl font-black text-slate-900 mt-0.5">
                AAROGYA DRISHTI OFFICIAL REFERRAL SLIP
              </h1>
              <p className="text-xs font-bold text-teal-800 font-telugu mt-0.5">
                టెర్షియరీ ఆంకాలజీ ఆసుపత్రి రెఫరల్ పత్రము
              </p>
            </div>

            {/* Pure QR code (Patient Code & Referral Only) */}
            <div className="shrink-0 text-center">
              <div
                data-testid="referral-qr-code"
                className="w-20 h-20 bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center p-1.5"
              >
                <QrCode className="w-12 h-12 text-white" />
                <span className="text-[9px] font-mono font-bold mt-0.5 tracking-tight">
                  {referral.patient?.patientCode?.slice(-4)}
                </span>
              </div>
              <span className="text-[9px] text-slate-500 font-mono block mt-1">ID Scan Code</span>
            </div>
          </div>

          {/* Core Identifiers Table */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-slate-200 pb-4">
            <div>
              <span className="text-slate-500 font-semibold block">Referral Slip No:</span>
              <span className="font-mono font-bold text-sm text-teal-900 block mt-0.5">
                {referral.referralCode}
              </span>
            </div>

            <div>
              <span className="text-slate-500 font-semibold block">Issue Date / తేది:</span>
              <span className="font-bold text-slate-900 block mt-0.5">{formattedDate}</span>
            </div>

            <div>
              <span className="text-slate-500 font-semibold block">Clinical Priority:</span>
              <span className="inline-block mt-0.5">
                <Badge variant={referral.priority === 'urgent' ? 'danger' : 'neutral'} size="sm">
                  {referral.priority?.toUpperCase()}
                </Badge>
              </span>
            </div>

            <div>
              <span className="text-slate-500 font-semibold block">Referring PHC:</span>
              <span className="font-bold text-slate-900 block mt-0.5">{referral.fromFacility}</span>
            </div>
          </div>

          {/* Patient Details */}
          <div className="space-y-2 border-b border-slate-200 pb-4 text-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Patient Identification / రోగి వివరాలు:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-slate-400 block text-[11px]">Patient Name:</span>
                <span className="font-bold text-sm text-slate-900">{referral.patient?.name}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Age & Sex:</span>
                <span className="font-bold text-slate-800">
                  {referral.patient?.approxAgeYears} Years • {referral.patient?.sex}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Location / నివాసం:</span>
                <span className="font-semibold text-slate-800">
                  {referral.patient?.village}, {referral.patient?.mandal} Mandal
                </span>
              </div>
            </div>
          </div>

          {/* Tertiary Facility & Destination */}
          <div className="space-y-2 border-b border-slate-200 pb-4 text-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
              Destination Hospital & Oncology Service / సిఫార్సు చేయబడిన ఆసుపత్రి:
            </span>
            <div className="p-3.5 rounded-xl bg-teal-50/50 border border-teal-200 space-y-1">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-teal-700" />
                <span className="font-black text-sm text-teal-950">
                  {referral.designatedHospital?.name}
                </span>
              </div>
              <p className="text-xs text-teal-900">
                Department: <strong>{referral.specialty}</strong> • Assigned Specialist:{' '}
                <strong>{referral.assignedSpecialist?.fullName}</strong>
              </p>
            </div>
          </div>

          {/* Minimal Clinical Detail (Privacy Guardrail) */}
          <div className="space-y-1 border-b border-slate-200 pb-4 text-xs">
            <span className="text-slate-500 font-semibold block uppercase tracking-wider text-[11px]">
              Triage Indication / రెఫరల్ కారణం (Non-Sensitive):
            </span>
            <p className="text-slate-800 font-medium">
              Secondary consultation for Oral Potentially Malignant Disorder (OPMD) evaluation and diagnostic investigation.
            </p>
            <span className="text-[10px] text-slate-400 italic">
              *Full histopathological and photographic records transmitted securely via direct hospital clinician network.
            </span>
          </div>

          {/* Patient Instructions in English and Telugu */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <span className="font-bold text-slate-800 block">
              Instructions for Patient & Family / రోగికి సూచనలు:
            </span>
            <ul className="list-disc list-inside space-y-1 text-slate-700 text-[11px]">
              <li>
                Please carry this printable referral slip or show the digital QR code on your mobile phone at the KGH Outpatient Desk.
              </li>
              <li className="font-telugu">
                ఆసుపత్రి రిసెప్షన్ వద్ద ఈ రెఫరల్ స్లిప్ లేదా మొబైల్‌లోని క్యూఆర్ (QR) కోడ్‌ను చూపించండి.
              </li>
              <li>
                Assistance with tribal patient transport or navigation is available through ITDA Paderu Arogya Mitras.
              </li>
            </ul>
          </div>

          {/* Footer & Signature Stamp Area */}
          <div className="pt-4 flex items-end justify-between text-xs text-slate-500 font-mono">
            <div>
              <span>Verification Hash: SHA256-7B90...42A1</span>
              <span className="block text-[10px]">Aarogya Drishti Health Stack v2.0</span>
            </div>
            <div className="text-right">
              <div className="w-32 border-b border-slate-400 mb-1" />
              <span className="text-[11px] font-bold text-slate-800">Authorizing Medical Officer</span>
              <span className="block text-[10px] text-slate-500">PHC G. Madugula Stamp</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReferralSlipModal;
