import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { publicApi } from '../../api/publicApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Button from '../../components/common/Button.jsx';
import StatCard from '../../components/common/StatCard.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileCheck2,
  Users,
  AlertTriangle,
  HeartPulse,
  Sparkles,
  Camera,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

export const HomePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  // Fetch live operational statistics from GET /api/v1/public/stats
  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
  } = useQuery({
    queryKey: ['publicStats'],
    queryFn: publicApi.getPublicStats,
    refetchInterval: 15000,
  });

  const handleStartScreening = () => {
    if (isAuthenticated) {
      if (user?.role === 'vhw') navigate('/vhw');
      else if (user?.role === 'mo') navigate('/mo');
      else navigate('/patient');
    } else {
      navigate('/login?redirect=/vhw');
    }
  };

  const handleBookConsult = () => {
    if (isAuthenticated) {
      navigate('/patient');
    } else {
      navigate('/login?redirect=/patient');
    }
  };

  return (
    <div className="space-y-16 pb-20">
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Hero Pitch */}
          <div className="lg:col-span-5 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-teal-50 border border-brand-teal-200 text-brand-teal text-xs font-semibold uppercase tracking-wider">
              <HeartPulse className="w-4 h-4 text-brand-teal" />
              <span>AAROHAN Hackathon 2026 Initiative</span>
            </div>

            <h1 className="text-3xl sm:text-4xl xl:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
              {t('hero.title')}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0">
              {t('hero.subtitle')}
            </p>

            {/* Hero CTAs */}
            <div className="flex flex-wrap gap-3 justify-center lg:justify-start pt-2">
              <Button
                variant="primary"
                size="lg"
                onClick={handleStartScreening}
                rightIcon={<ArrowRight className="w-5 h-5" />}
              >
                {t('hero.ctaScreening')}
              </Button>

              <Button
                variant="accent"
                size="lg"
                onClick={handleBookConsult}
                rightIcon={<Calendar className="w-5 h-5" />}
              >
                {t('hero.ctaConsult')}
              </Button>

            </div>
          </div>

          {/* Hero Clinical AI Screening Showcase */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-teal-500/10 via-teal-500/5 to-transparent rounded-full blur-2xl pointer-events-none" />

              <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-teal-300 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                  <span>Real-Time AI Vision Diagnostics • ప్రత్యక్ష AI స్క్రీనింగ్</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Model: Aarogya-Vision-OralNet-v1.4</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Target Oral Sites</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Buccal Cheek', 'Lateral Tongue', 'Hard Palate', 'Gingiva / Gums', 'Floor of Mouth'].map((site) => (
                      <span key={site} className="px-2 py-0.5 rounded-md bg-teal-950 text-teal-300 border border-teal-800 text-[11px] font-semibold">
                        {site}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">OPMD Classified Spectrum</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Leukoplakia', 'Erythroplakia', 'OSMF', 'Lichen Planus', 'Carcinoma'].map((cond) => (
                      <span key={cond} className="px-2 py-0.5 rounded-md bg-orange-950/60 text-orange-300 border border-orange-800/60 text-[11px] font-semibold">
                        {cond}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-950/60 to-slate-800/80 border border-teal-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Instant Clarity Gating & Risk Triage</span>
                  </h4>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Live camera stream or instant photo upload with 24-hr Medical Officer review SLA.
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-2xl font-black text-emerald-400 font-mono">94%</span>
                  <span className="block text-[10px] text-slate-400 font-bold uppercase">AI Accuracy</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="primary"
                  className="bg-brand-teal hover:bg-teal-600 text-white font-bold text-xs"
                  onClick={() => navigate('/patient/dashboard')}
                  leftIcon={<Camera className="w-4 h-4" />}
                >
                  Launch Live AI Oral Scanner
                </Button>
                <Button
                  variant="outline"
                  className="border-slate-600 text-slate-200 hover:bg-slate-800 hover:text-white font-bold text-xs"
                  onClick={() => navigate('/register-patient')}
                  leftIcon={<UserPlus className="w-4 h-4 text-orange-400" />}
                >
                  New Patient Registration
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Public Stats Dashboard */}
      <section className="bg-slate-100/80 py-12 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {t('stats.heading')}
            </h2>
            <p className="text-sm text-slate-600 mt-2">{t('stats.subheading')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
            <StatCard
              title={t('stats.totalScreenings')}
              value={stats?.totalScreenings}
              subtitle="Village encounters"
              icon={<Users className="w-5 h-5" />}
              isLoading={statsLoading}
              isError={statsError}
              errorText={t('stats.error')}
            />

            <StatCard
              title={t('stats.doctorReviews')}
              value={stats?.doctorReviews}
              subtitle="PHC signed notes"
              icon={<CheckCircle2 className="w-5 h-5" />}
              isLoading={statsLoading}
              isError={statsError}
              errorText={t('stats.error')}
            />

            <StatCard
              title={t('stats.referrals')}
              value={stats?.referrals}
              subtitle="Tertiary escalations"
              icon={<ArrowRight className="w-5 h-5" />}
              isLoading={statsLoading}
              isError={statsError}
              errorText={t('stats.error')}
            />

            <StatCard
              title={t('stats.completedAppointments')}
              value={stats?.completedAppointments}
              subtitle="Specialist consults"
              icon={<Calendar className="w-5 h-5" />}
              isLoading={statsLoading}
              isError={statsError}
              errorText={t('stats.error')}
            />

            <StatCard
              title={t('stats.pendingInvestigations')}
              value={stats?.pendingInvestigations}
              subtitle="Biopsy tracking"
              icon={<FileCheck2 className="w-5 h-5" />}
              isLoading={statsLoading}
              isError={statsError}
              errorText={t('stats.error')}
            />
          </div>
        </div>
      </section>

      {/* How It Works Continuum */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
            Clinical Governance
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            {t('howItWorks.heading')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            {t('howItWorks.subheading')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center font-bold text-lg">
              1
            </div>
            <h3 className="font-bold text-slate-900">{t('howItWorks.step1Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('howItWorks.step1Desc')}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center font-bold text-lg">
              2
            </div>
            <h3 className="font-bold text-slate-900">{t('howItWorks.step2Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('howItWorks.step2Desc')}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center font-bold text-lg">
              3
            </div>
            <h3 className="font-bold text-slate-900">{t('howItWorks.step3Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('howItWorks.step3Desc')}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center font-bold text-lg">
              4
            </div>
            <h3 className="font-bold text-slate-900">{t('howItWorks.step4Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('howItWorks.step4Desc')}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center font-bold text-lg">
              5
            </div>
            <h3 className="font-bold text-slate-900">{t('howItWorks.step5Title')}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {t('howItWorks.step5Desc')}
            </p>
          </div>
        </div>
      </section>

      {/* AI clinical safety note */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 text-center">
            Clinicians make every care decision
          </h2>
          <DisclaimerBanner variant="ai" />
        </div>
      </section>

      {/* Oral Health Awareness Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-sm space-y-8">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              Community Health Awareness
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              {t('awareness.heading')}
            </h2>
            <div className="mt-4 p-4 rounded-xl bg-brand-orange-50 border border-brand-orange-200 text-brand-orange-800 text-sm flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 text-brand-orange" />
              <span>{t('awareness.habitWarning')}</span>
            </div>
          </div>

          <div>
            <h3 className="font-bold text-slate-900 text-lg mb-4">
              {t('awareness.symptomsHeading')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-slate-700 font-medium">
                  {t('awareness.symptom1')}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-slate-700 font-medium">
                  {t('awareness.symptom2')}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-slate-700 font-medium">
                  {t('awareness.symptom3')}
                </span>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-brand-teal shrink-0 mt-0.5" />
                <span className="text-xs sm:text-sm text-slate-700 font-medium">
                  {t('awareness.symptom4')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
