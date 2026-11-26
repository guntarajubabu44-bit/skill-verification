import React from 'react';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { Users, WifiOff, Camera, ShieldCheck, HeartPulse } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const HealthWorkersPage = () => {
  const navigate = useNavigate();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-3 text-center max-w-2xl mx-auto">
        <Badge variant="teal" size="lg">Frontline Healthcare</Badge>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Village Health Worker (ASHA / ANM) Portal
        </h1>
        <p className="text-sm text-slate-600">
          Tools, protocols, and offline-first mobile workflows designed for frontline tribal health workers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-brand-teal-50 text-brand-teal flex items-center justify-center">
            <WifiOff className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">Zero-Connectivity Operation</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Register patients and capture intraoral photography deep in remote tribal hamlets. Encrypted records save to local storage and sync automatically at the PHC.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Camera className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">Instant Photo Quality Feedback</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Immediate in-camera detection of blur, insufficient lighting, or saliva glare prompts immediate recapture while the patient is present.
          </p>
        </Card>

        <Card className="space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <HeartPulse className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">Bilingual Telugu Consent</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Audio-assisted consent scripts in conversational Telugu ensure tribal citizens understand the purpose of screening without intimidation.
          </p>
        </Card>
      </div>

      <div className="bg-brand-teal-50 rounded-2xl p-8 border border-brand-teal-200 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-brand-teal-900">
            Are you a registered ASHA or ANM in ITDA Paderu?
          </h3>
          <p className="text-sm text-brand-teal-800">
            Log in to your assigned PHC portal to view your screening queue and follow-up tasks.
          </p>
        </div>
        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate('/login?role=vhw')}
        >
          Health Worker Login
        </Button>
      </div>
    </div>
  );
};

export default HealthWorkersPage;
