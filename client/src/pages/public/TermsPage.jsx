import React from 'react';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { AlertTriangle, Stethoscope } from 'lucide-react';

export const TermsPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3">
        <Badge variant="warning" size="lg">Terms of Service</Badge>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Terms of Use & Clinical SaMD Disclaimer
        </h1>
        <p className="text-sm text-slate-600">
          Governing the Investigational Decision-Support Prototype (AAROHAN Hackathon 2026)
        </p>
      </div>

      <Card className="space-y-6">
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm leading-relaxed">
            <strong>MANDATORY REGULATORY DISCLAIMER:</strong> AAROGYA DRISHTI is an investigational decision-support research prototype. It has not been approved or cleared by the Central Drugs Standard Control Organisation (CDSCO), US FDA, or CE-MDR.
          </div>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">1. Nature of the Service</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            The platform provides workflow management, offline photographic capture, and non-binding AI risk scoring solely to assist qualified healthcare workers and medical officers in prioritizing visual oral examinations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-brand-teal" />
            <span>2. Clinician Autonomy & Final Authority</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            The AI model does NOT confirm, diagnose, or rule out cancer. Medical Officers and Specialists retain complete clinical autonomy and may agree, disagree, or completely override automated advisories. Definitive diagnosis of malignancy requires physical histological biopsy examination.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900">3. Demonstration and Synthetic Test Records</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            All demonstration cases, patient names (e.g. Korra Devudu), pathology summaries, and images displayed in evaluation modes are synthetic demo records created for research and hackathon benchmarking.
          </p>
        </section>
      </Card>
    </div>
  );
};

export default TermsPage;
