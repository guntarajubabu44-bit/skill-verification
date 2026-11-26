import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  User,
  UserPlus,
  Fingerprint,
  QrCode,
  MapPin,
  Sparkles,
  Camera,
  Send,
  GitPullRequest,
  Clock,
  BarChart2,
  CheckCircle2,
} from 'lucide-react';

export const StaffSidebar = ({ activeSection = 'village_list', onSelectSection }) => {
  const { language } = useLanguage();
  const isTe = language === 'te';

  const menuItems = [
    {
      id: 'profile',
      label: 'Staff Profile',
      labelTe: 'సిబ్బంది ప్రొఫైల్',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'village_list',
      label: 'Village-wise Patient List',
      labelTe: 'గ్రామాల వారీగా రోగుల జాబితా',
      icon: <MapPin className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'register_patient',
      label: 'Patient Registration',
      labelTe: 'నూతన రోగి నమోదు',
      icon: <UserPlus className="w-4 h-4 text-teal-600" />,
    },
    {
      id: 'generate_id',
      label: 'Generate Patient ID',
      labelTe: 'రోగి ID జనరేషన్',
      icon: <Fingerprint className="w-4 h-4 text-blue-600" />,
    },
    {
      id: 'qr_scanner',
      label: 'Generate & Scan QR Code',
      labelTe: 'QR కోడ్ స్కాన్ & ముద్రణ',
      icon: <QrCode className="w-4 h-4 text-purple-600" />,
    },
    {
      id: 'screening_registration',
      label: 'Oral Screening Registration',
      labelTe: 'నోటి స్క్రీనింగ్ నమోదు',
      icon: <Sparkles className="w-4 h-4 text-amber-600" />,
    },
    {
      id: 'upload_images',
      label: 'Upload Patient Oral Images',
      labelTe: 'నోటి ఫోటోల అప్‌లోడ్',
      icon: <Camera className="w-4 h-4 text-rose-600" />,
    },
    {
      id: 'submit_screening',
      label: 'Submit Screening Details',
      labelTe: 'స్క్రీనింగ్ సమర్పణ',
      icon: <Send className="w-4 h-4 text-teal-700" />,
    },
    {
      id: 'referral_tracking',
      label: 'Referral Tracking',
      labelTe: 'రెఫరల్ ట్రాకింగ్',
      icon: <GitPullRequest className="w-4 h-4 text-orange-600" />,
    },
    {
      id: 'followups',
      label: 'Follow-up Updates',
      labelTe: 'ఫాలో-అప్ వివరాలు',
      icon: <Clock className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'village_stats',
      label: 'Assigned Village Statistics',
      labelTe: 'కేటాయించిన గ్రామాల గణాంకాలు',
      icon: <BarChart2 className="w-4 h-4 text-cyan-600" />,
    },
  ];

  return (
    <nav className="space-y-1.5" aria-label="Healthcare Staff Dashboard Navigation">
      <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
        {isTe ? 'ఫీల్డ్ కార్యకలాపాలు' : 'Field Operations'}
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
                ? 'bg-[#FF8C42] text-white shadow-sm shadow-[#FF8C42]/25 font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
          >
            <span className={isActive ? 'text-white' : 'text-slate-500'}>
              {item.icon}
            </span>
            <span className="truncate">{isTe ? item.labelTe : item.label}</span>
          </button>
        );
      })}

      <div className="pt-4 mt-4 border-t border-slate-100 px-3">
        <div className="p-3 rounded-xl bg-orange-50 border border-orange-100 text-orange-950 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-orange-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-orange-600" />
            <span>ITDA Paderu Tribal Agency</span>
          </div>
          <p className="text-orange-800/80 leading-relaxed">
            {isTe
              ? 'ఆఫ్‌లైన్ మరియు లోకల్ సింక్ మోడ్ సక్రియంగా ఉంది.'
              : 'Local offline-first caching active for remote hilly tribal mandals.'}
          </p>
        </div>
      </div>
    </nav>
  );
};

export default StaffSidebar;
