import React from 'react';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { ShieldCheck, Lock, EyeOff, FileText } from 'lucide-react';

export const PrivacyPolicyPage = () => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3">
        <Badge variant="teal" size="lg">Legal Compliance</Badge>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Privacy Policy & DPDP Act 2023 Principles
        </h1>
        <p className="text-sm text-slate-600">
          Last updated: November 2026 • Governed under the Digital Personal Data Protection Act, 2023 (India)
        </p>
      </div>

      <Card className="space-y-6">
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-teal" />
            <span>1. Purpose-Bound Informed Consent</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Personal data is collected strictly for oral cancer screening, clinical doctor review, and oncology treatment linkage. Consent is captured in plain conversational Telugu or English and recorded in verifiable database records. Patients may revoke consent at any time.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-brand-orange" />
            <span>2. Field-Level Encryption & Security Safeguards</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Direct personal identifiers (patient names, phone numbers) are encrypted at rest using AES-256-GCM. Duplicate detection utilizes salted, one-way deterministic SHA-256 phone hashes without exposing raw phone numbers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <EyeOff className="w-5 h-5 text-purple-600" />
            <span>3. Small-Cell Suppression & Data Minimization</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            District Administrators have no access to patient-level records. Aggregated public health dashboard metrics automatically suppress counts between 1 and 4 (&lt; 5) to prevent re-identification of rural patients in small hamlets.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-emerald-600" />
            <span>4. Tamper-Evident Audit Ledger</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            All data mutations, status changes, and clinical reads write an immutable, append-only log anchored by a SHA-256 cryptographic hash chain, allowing detection of unauthorized tampering.
          </p>
        </section>
      </Card>
    </div>
  );
};

export default PrivacyPolicyPage;
