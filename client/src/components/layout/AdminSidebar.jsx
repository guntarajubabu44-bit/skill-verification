import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  UserCheck,
  Building2,
  Activity,
  GitPullRequest,
  BarChart3,
  Server,
  FileCheck2,
  Shield,
  UserPlus,
} from 'lucide-react';

export const AdminSidebar = ({ activeSection = 'overview', onSelectSection }) => {
  const { language } = useLanguage();
  const isTe = language === 'te';

  const menuItems = [
    {
      id: 'overview',
      label: 'Admin Overview',
      labelTe: 'అడ్మిన్ అవలోకనం',
      icon: <LayoutDashboard className="w-4 h-4" />,
    },
    {
      id: 'patients',
      label: 'Patient Management',
      labelTe: 'రోగుల నిర్వహణ',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'doctors',
      label: 'Doctor Management',
      labelTe: 'డాక్టర్ల నిర్వహణ',
      icon: <Stethoscope className="w-4 h-4" />,
    },
    {
      id: 'account_registration',
      label: 'Doctor & Admin Registration',
      labelTe: 'డాక్టర్ మరియు అడ్మిన్ నమోదు',
      icon: <UserPlus className="w-4 h-4" />,
    },
    {
      id: 'staff',
      label: 'Staff Management',
      labelTe: 'సిబ్బంది నిర్వహణ',
      icon: <UserCheck className="w-4 h-4" />,
    },
    {
      id: 'hospitals',
      label: 'Hospital Management',
      labelTe: 'ఆసుపత్రుల నిర్వహణ',
      icon: <Building2 className="w-4 h-4" />,
    },
    {
      id: 'screenings',
      label: 'Screening Statistics',
      labelTe: 'స్క్రీనింగ్ గణాంకాలు',
      icon: <Activity className="w-4 h-4 text-teal-600" />,
    },
    {
      id: 'referrals',
      label: 'Referral Management',
      labelTe: 'రెఫరల్ నిర్వహణ',
      icon: <GitPullRequest className="w-4 h-4 text-orange-600" />,
    },
    {
      id: 'analytics',
      label: 'District Analytics',
      labelTe: 'జిల్లా స్థాయి విశ్లేషణ',
      icon: <BarChart3 className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'platform',
      label: 'Platform Monitoring',
      labelTe: 'ప్లాట్‌ఫారమ్ పర్యవేక్షణ',
      icon: <Server className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'audit',
      label: 'DPDP Audit Logs',
      labelTe: 'ఆడిట్ లాగ్‌లు',
      icon: <FileCheck2 className="w-4 h-4 text-purple-600" />,
    },
  ];

  return (
    <nav className="space-y-1.5" aria-label="Admin Dashboard Navigation">
      <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
        {isTe ? 'అడ్మినిస్ట్రేషన్' : 'Administration'}
      </div>

      {menuItems.map((item) => {
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSection && onSelectSection(item.id)}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
              isActive
                ? 'bg-[#1E293B] text-white shadow-sm font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
          >
            <span className={isActive ? 'text-teal-400' : 'text-slate-500'}>
              {item.icon}
            </span>
            <span className="truncate">{isTe ? item.labelTe : item.label}</span>
          </button>
        );
      })}

      <div className="pt-4 mt-4 border-t border-slate-100 px-3">
        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-slate-900">
            <Shield className="w-3.5 h-3.5 text-slate-700" />
            <span>District ITDA Paderu</span>
          </div>
          <p className="text-slate-500 leading-relaxed">
            {isTe
              ? 'ఆంధ్రప్రదేశ్ ప్రభుత్వం గిరిజన సంక్షేమ మరియు ఆరోగ్య శాఖ పర్యవేక్షణ.'
              : 'Tribal Tele-Oncology Oversight System. All changes are cryptographically audited.'}
          </p>
        </div>
      </div>
    </nav>
  );
};

export default AdminSidebar;
