import React from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { HeartPulse, ShieldCheck, MapPin, Award } from 'lucide-react';

export const AboutPage = () => {
  const { t } = useTranslation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="teal" size="lg">
          AAROHAN Inter-Centre Hackathon 2026
        </Badge>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          About AAROGYA DRISHTI
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          A closed-loop, digital health triage and oncology navigation continuum engineered for the tribal Agency areas of ITDA Paderu, Alluri Sitharama Raju District, Andhra Pradesh.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="space-y-3">
          <div className="w-10 h-10 rounded-xl bg-brand-teal-50 text-brand-teal flex items-center justify-center">
            <HeartPulse className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg text-slate-900">The Tribal Healthcare Challenge</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            In hilly mandals like G. Madugula, Araku, and Chintapalli, oral potentially malignant disorders (OPMD) are aggravated by traditional habits. Geographic isolation and specialist shortages cause late stage presentation.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="w-10 h-10 rounded-xl bg-brand-orange-50 text-brand-orange flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg text-slate-900">Clinical Decision Support</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            We empower frontline ASHA workers with offline-first image capture, Sharp quality gating, and non-binding AI heatmaps that accelerate doctor reviews without replacing clinical judgment.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-lg text-slate-900">DPDP Act 2023 Compliance</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Patient personal data is protected by field-level AES-256-GCM encryption, tamper-evident SHA-256 audit chaining, purpose-bound consent, and small-cell suppression (&lt; 5).
          </p>
        </Card>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-slate-200 space-y-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="w-5 h-5 text-brand-teal" />
          <span>Regional Mandals of ITDA Paderu Pilot</span>
        </h2>
        <p className="text-sm text-slate-600">
          The planned clinical pilot roadmap encompasses 11 mandals: Paderu, G. Madugula, Araku Valley, Ananthagiri, Dumbriguda, Hukumpeta, Pedabayalu, Munchingiputtu, Koyyuru, Chintapalli, and G.K. Veedhi.
        </p>
      </div>
    </div>
  );
};

export default AboutPage;
