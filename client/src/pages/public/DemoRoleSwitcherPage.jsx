import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Shield,
  UserCheck,
  Stethoscope,
  Building2,
  FlaskConical,
  Compass,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';

export const EVALUATOR_PERSONAS = [
  {
    id: 'vhw',
    role: 'staff',
    fullName: 'Smt. K. Bhavani',
    titleEn: 'Healthcare Staff (ASHA / ANM)',
    titleTe: 'గ్రామ ఆరోగ్య కార్యకర్త (ఆశా / ANM)',
    facility: 'Nurmati Habitation, G. Madugula Mandal',
    email: 'vhw.gmadugula@aarogya.gov.in',
    portalUrl: '/staff/dashboard',
    icon: UserCheck,
    color: 'teal',
    scope: 'Oral photography, offline screening queue, demographic intake',
    badge: 'Staff Dashboard',
  },
  {
    id: 'mo',
    role: 'doctor',
    fullName: 'Dr. Ramesh Kumar, MBBS',
    titleEn: 'PHC Medical Officer / Doctor',
    titleTe: 'PHC మెడికల్ ఆఫీసర్',
    facility: 'PHC G. Madugula (Tribal Agency)',
    email: 'mo.gmadugula@aarogya.gov.in',
    portalUrl: '/doctor/dashboard',
    icon: Stethoscope,
    color: 'orange',
    scope: 'Clinical review queue, AI advisory assessment, electronic signing, referral generation',
    badge: 'Doctor Dashboard',
  },
  {
    id: 'specialist',
    role: 'doctor',
    fullName: 'Dr. A. K. Rao, MS, MCh (Surgical Oncology)',
    titleEn: 'Head & Neck Specialist Oncologist',
    titleTe: 'స్పెషలిస్ట్ ఆంకాలజిస్ట్',
    facility: 'King George Hospital (KGH), Visakhapatnam',
    email: 'specialist.kgh@aarogya.gov.in',
    portalUrl: '/doctor/dashboard',
    icon: Building2,
    color: 'indigo',
    scope: 'Telemedicine video consultations, tissue biopsy orders, definitive conclusions',
    badge: 'Doctor Dashboard',
  },
  {
    id: 'diagnostic_staff',
    role: 'staff',
    fullName: 'Sri S. Appala Naidu',
    titleEn: 'Diagnostic Facility Staff (Pathology Lab)',
    titleTe: 'డయాగ్నస్టిక్ ల్యాబ్ సిబ్బంది',
    facility: 'Central Pathology Laboratory, KGH',
    email: 'lab.kgh@aarogya.gov.in',
    portalUrl: '/staff/dashboard',
    icon: FlaskConical,
    color: 'purple',
    scope: 'Sample intake, specimen logistics tracking, pathology PDF/image report upload',
    badge: 'Staff Dashboard',
  },
  {
    id: 'navigator',
    role: 'staff',
    fullName: 'Nav. M. Appalaraju',
    titleEn: 'Tribal Patient Navigator',
    titleTe: 'గిరిజన రోగి నావిగేటర్',
    facility: 'ITDA Paderu Division Office',
    email: 'navigator.paderu@aarogya.gov.in',
    portalUrl: '/staff/dashboard',
    icon: Compass,
    color: 'emerald',
    scope: 'Overdue case resolution, tribal feeder ambulance booking, bilingual follow-up',
    badge: 'Staff Dashboard',
  },
  {
    id: 'district_admin',
    role: 'admin',
    fullName: 'Dr. G. Hemalatha, IAS',
    titleEn: 'District Health Officer / ITDA Project Officer',
    titleTe: 'జిల్లా వైద్యాధికారి / ఐటీడీఏ అధికారి',
    facility: 'ASR District Collectorate & ITDA Paderu',
    email: 'district.asr@aarogya.gov.in',
    portalUrl: '/admin/dashboard',
    icon: Shield,
    color: 'slate',
    scope: 'Aggregated analytics, small-cell DPDP suppression monitoring, immutable audit trail',
    badge: 'Admin Dashboard',
  },
  {
    id: 'hospital_manager',
    role: 'admin',
    fullName: 'Sri K. Narayana Murthy',
    titleEn: 'Hospital Operations Manager',
    titleTe: 'ఆసుపత్రి నిర్వహణ మేనేజర్',
    facility: 'King George Hospital (KGH) Regional Cancer Centre',
    email: 'manager.kgh@aarogya.gov.in',
    portalUrl: '/admin/dashboard',
    icon: Building2,
    color: 'indigo',
    scope: 'Doctor empanelment, qualification verification, credential provisioning, urgent triage',
    badge: 'Admin Dashboard',
  },
  {
    id: 'patient',
    role: 'patient',
    fullName: 'Sri Pangi Nani (23 Yrs)',
    titleEn: 'Patient / Tribal Citizen (Male, 23 Yrs)',
    titleTe: 'రోగి / పౌరుడు (పురుషుడు, 23 సం)',
    facility: 'Nurmati Habitation, G. Madugula Mandal',
    email: 'patient.pangi@aarogya.gov.in',
    portalUrl: '/patient/dashboard',
    icon: Users,
    color: 'amber',
    scope: 'Oral screening, AI risk report, appointment booking, secure specialist video call',
    badge: 'Patient Dashboard',
  },
];

export const DemoRoleSwitcherPage = () => {
  const { language } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleQuickLogin = async (persona) => {
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: persona.email || persona.role,
          password: 'Pass@12345',
        }),
      });
      const data = await res.json();
      if (data.success && data.data?.accessToken) {
        login({
          id: data.data.user?.id || data.data.user?._id || `user-${persona.id}`,
          fullName: data.data.user?.fullName || persona.fullName,
          email: data.data.user?.email || persona.email,
          role: data.data.user?.role || persona.role,
          facility: persona.facility,
          accessToken: data.data.accessToken,
        });
        navigate(persona.portalUrl);
        return;
      }
    } catch (err) {
      console.warn('Real backend auth failed in role switcher, fallback to mock:', err);
    }

    login({
      id: `user-${persona.id}-demo`,
      fullName: persona.fullName,
      email: persona.email,
      role: persona.role,
      facility: persona.facility,
    });
    navigate(persona.portalUrl);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold border border-amber-200">
          <Sparkles className="w-3.5 h-3.5 text-amber-700" />
          <span>HACKATHON EVALUATOR & DEMO WORKBENCH</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          {language === 'te'
            ? 'మూల్యాంకన రోల్ స్విచ్చర్ & ఎండ్-టు-ఎండ్ డెమో'
            : 'Evaluator Persona Switcher & 15-Step Clinical Walkthrough'}
        </h1>
        <p className="text-sm text-slate-600">
          {language === 'te'
            ? 'ఒకే క్లిక్‌తో ఏదైనా పాత్రలోకి లాగిన్ అవ్వండి మరియు పూర్తి సంరక్షణ ప్రయాణాన్ని పరీక్షించండి. అన్ని రికార్డులు కృత్రిమమైనవి.'
            : 'Instantly authenticate as any clinical or administrative stakeholder without entering passwords. Every test record uses synthetic data and operates under strict DPDP compliance.'}
        </p>
      </div>

      {/* Mandatory Prototype Banner */}
      <DisclaimerBanner variant="demo" />

      {/* 15-Step Demo Patient Context Card */}
      <Card className="bg-gradient-to-r from-teal-50/70 via-white to-amber-50/50 border-teal-200 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-teal-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-3 h-3 rounded-full bg-brand-orange animate-ping" />
            <h2 className="text-base font-extrabold text-slate-900">
              {language === 'te'
                ? 'స్టాండర్డ్ కేస్: పాంగి నాని (23 సం., పురుషుడు, జి. మాడుగుల)'
                : 'Evaluator Patient Profile: Sri Pangi Nani (23 Yrs, Male • G. Madugula)'}
            </h2>
          </div>
          <span className="text-xs font-bold text-brand-teal bg-white px-3 py-1 rounded-full border border-brand-teal/30">
            Synthetic Oral Dysplasia Case
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700">
          <div className="bg-white/80 p-3 rounded-xl border border-slate-100 space-y-1">
            <span className="font-bold text-slate-900 block">Clinical Presentation:</span>
            <p>Persistent, non-scrapable white patch on left buccal mucosa lasting over 21 days with mild burning.</p>
          </div>
          <div className="bg-white/80 p-3 rounded-xl border border-slate-100 space-y-1">
            <span className="font-bold text-slate-900 block">Carcinogen Exposure:</span>
            <p>Chronic chewing of raw tobacco with slaked lime (khaini) for 18 years; agency habitation resident.</p>
          </div>
          <div className="bg-white/80 p-3 rounded-xl border border-slate-100 space-y-1">
            <span className="font-bold text-slate-900 block">Target Clinical Goal:</span>
            <p>ASHA screening $\to$ PHC review $\to$ KGH video consult $\to$ Biopsy order & lab linkage $\to$ Cancer treatment.</p>
          </div>
        </div>
      </Card>

      {/* 7 Evaluator Personas Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-teal" />
            <span>{language === 'te' ? 'అందుబాటులో ఉన్న మూల్యాంకన ఖాతాలు' : 'Available Evaluator Personas'}</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">Click any card to assume identity</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {EVALUATOR_PERSONAS.map((persona) => {
            const Icon = persona.icon;
            return (
              <div
                key={persona.id}
                data-testid={`persona-card-${persona.id}`}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-all p-5 flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 rounded-xl bg-slate-100 text-slate-800 group-hover:bg-brand-teal/10 group-hover:text-brand-teal transition-colors">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full font-mono">
                      {persona.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 text-base leading-snug">{persona.fullName}</h3>
                    <p className="text-xs font-semibold text-brand-teal mt-0.5">
                      {language === 'te' ? persona.titleTe : persona.titleEn}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                      <span>{persona.facility}</span>
                    </p>
                  </div>

                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                    <strong className="text-slate-800 block mb-0.5">Role Clearance:</strong>
                    {persona.scope}
                  </div>
                </div>

                <Button
                  variant="primary"
                  onClick={() => handleQuickLogin(persona)}
                  data-testid={`switch-to-${persona.id}`}
                  className="w-full justify-center min-h-[44px] text-xs font-bold gap-1.5 shadow-2xs"
                >
                  <span>{language === 'te' ? 'లాగిన్ & పోర్టల్‌కు వెళ్ళండి' : 'Launch Portal as This Role'}</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DemoRoleSwitcherPage;
