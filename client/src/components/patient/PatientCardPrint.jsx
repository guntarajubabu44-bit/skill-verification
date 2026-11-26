import React from 'react';
import { Printer, QrCode, Activity, Phone, ShieldCheck } from 'lucide-react';
import Button from '../common/Button.jsx';

export const PatientCardPrint = ({
  patient,
  qrDataUrl,
  className = '',
}) => {
  if (!patient) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Action Bar */}
      <div className="flex items-center justify-between no-print">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Official Patient Screening Pass
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handlePrint}
          leftIcon={<Printer className="w-4 h-4 text-brand-teal" />}
          className="min-h-[44px]"
        >
          Print Patient Card
        </Button>
      </div>

      {/* Printable Card Container */}
      <div
        id="printable-patient-card"
        className="bg-white rounded-3xl border-2 border-slate-300 p-6 sm:p-8 shadow-md print:shadow-none print:border-black print:m-0 max-w-xl mx-auto space-y-6 relative overflow-hidden"
      >
        {/* Card Header */}
        <div className="flex items-center justify-between border-b-2 border-brand-teal pb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-teal text-white flex items-center justify-center font-bold">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-brand-teal block">
                ITDA Paderu Oral Health Initiative
              </span>
              <h3 className="font-extrabold text-xl text-slate-900 leading-tight">
                AAROGYA DRISHTI CARD
              </h3>
              <span className="text-xs text-slate-500 font-telugu">
                ఆరోగ్య దృష్టి - రోగి గుర్తింపు కార్డు
              </span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-slate-400 block font-mono">EST. 2026</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3 h-3" />
              <span>DPDP Verified</span>
            </span>
          </div>
        </div>

        {/* Card Body: Info + QR Code */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          {/* Patient Details */}
          <div className="sm:col-span-8 space-y-3">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide block">
                Unique Patient ID / రోగి ID
              </span>
              <span className="text-2xl font-mono font-extrabold text-brand-teal tracking-tight">
                {patient.patientCode || 'AD-PENDING'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-[10px] font-medium text-slate-500 uppercase block">Name / పేరు</span>
                <span className="font-bold text-slate-900">{patient.name}</span>
              </div>

              <div>
                <span className="text-[10px] font-medium text-slate-500 uppercase block">Age & Sex / వయస్సు & లింగం</span>
                <span className="font-semibold text-slate-800">
                  {patient.approxAgeYears} yrs • {patient.sex}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-medium text-slate-500 uppercase block">Village / గ్రామం</span>
                <span className="font-medium text-slate-800">
                  {patient.address?.village || 'G. Madugula'}
                </span>
              </div>

              <div>
                <span className="text-[10px] font-medium text-slate-500 uppercase block">Mandal / మండలం</span>
                <span className="font-medium text-slate-800">
                  {patient.address?.mandal || 'ITDA Agency'}
                </span>
              </div>
            </div>

            <div className="pt-1">
              <span className="text-[10px] font-medium text-slate-500 uppercase block">Linked PHC / ప్రాథమిక ఆరోగ్య కేంద్రం</span>
              <span className="text-xs font-semibold text-brand-orange-800 bg-brand-orange-50 px-2 py-1 rounded-md border border-brand-orange-200 inline-block">
                {patient.address?.phc || 'PHC G. Madugula'}
              </span>
            </div>
          </div>

          {/* Pure Identifier QR Code */}
          <div className="sm:col-span-4 flex flex-col items-center justify-center p-3 bg-slate-50 rounded-2xl border border-slate-200">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR code for patient ${patient.patientCode}`}
                className="w-32 h-32 object-contain"
              />
            ) : (
              <div className="w-32 h-32 bg-white rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 p-2 text-center">
                <QrCode className="w-10 h-10 mb-1 text-slate-300" />
                <span className="text-[9px]">QR Generator</span>
              </div>
            )}
            <span className="text-[10px] font-mono text-slate-500 text-center mt-1">
              Pure ID Only • Zero PII
            </span>
          </div>
        </div>

        {/* Card Footer */}
        <div className="border-t border-slate-200 pt-3 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2">
          <div className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-brand-teal" />
            <span>Toll-Free Health Desk: <strong>104</strong> • Emergency: <strong>108</strong></span>
          </div>
          <span className="font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
            NOT FOR CLINICAL USE (DEMO)
          </span>
        </div>
      </div>
    </div>
  );
};

export default PatientCardPrint;
